import { app, BaseWindow, WebContentsView, screen, ipcMain, dialog, nativeTheme } from 'electron'

import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { AnnotationStorage } from './managers/annotation.js'
import { SettingsManager } from './managers/settings.js'
import { LocalizationManager } from './localization/index.js'
import { ProviderManager } from './managers/providers.js'
import { MetadataManager } from './managers/metadata.js'
import { TagManager } from './managers/tags.js'
import { TabManager } from './managers/tabs.js'
import { converters, isHttpUrl } from './converters.js'
import { importConverted, isConverted, removeConverted } from './managers/converted.js'

app.setName("Muon")
nativeTheme.themeSource = "dark"


var tabManager = null;
var settingsManager = null;
var localizationManager = null;
var metadataManager = null;
var tagManager = null;
var providerManager = null;
var annotationStorage = null;
var convertedDir = null;
var conversion = null;

app.whenReady().then(async () => {

	const settingsDir = path.join(app.getPath('userData'), 'muon')
	const settingsPath = path.join(settingsDir, 'settings.json')
	const databasePath = path.join(settingsDir, 'muon.db')
	convertedDir = path.join(settingsDir, 'converted')

	const viewerFile = path.join(import.meta.dirname, './pdfjs/web/viewer.html');
	const viewerPreload = path.join(import.meta.dirname, './preload/pdfjs.js');

	settingsManager = new SettingsManager(settingsPath, settingsDir);
	const catalog = JSON.parse(fs.readFileSync(new URL('./localization/translations.json', import.meta.url), 'utf8'))
	localizationManager = new LocalizationManager(settingsManager, catalog)

	providerManager = new ProviderManager({
		providerPath: path.join(import.meta.dirname, "providers", "entry.js"),
		provider: settingsManager.settings.providers.name,
		onPort: (url) => {
			settingsManager.settings.providers.url = url;
			console.log("provider:", url)
		},
		onReady: () => {
			console.log("create window")

			const overlayConfig = {
				color: "#00000000",
				symbolColor: "#909095"
			}

			const win = new BaseWindow({ 
				frame: process.platform === "win32",
				titleBarStyle: "hidden",
				titleBarOverlay: process.platform === "win32" ? overlayConfig : false
			 });

			win.removeMenu()

			console.log("create tabs view")

			console.log("dirname: ", import.meta.dirname)

			const tabs = new WebContentsView({ 
				webPreferences: { 
					preload: path.join(import.meta.dirname, './preload/tabs.js', )
				}
			});


			tabs.webContents.loadFile(path.join(import.meta.dirname, "ui/tabs/index.html"))
			tabs.setBounds(screen.getPrimaryDisplay().bounds)
			win.contentView.addChildView(tabs)


			console.log("connect to database")

			const db = new DatabaseSync(databasePath);

			db.exec(`
				CREATE TABLE IF NOT EXISTS metadata (
					hash TEXT PRIMARY KEY,
					title TEXT NOT NULL,
					url TEXT NOT NULL,
					provider TEXT NOT NULL,

					pages INTEGER DEFAULT NULL,
					preview TEXT DEFAULT NULL,

					opened_at TEXT NULL,
					created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
					updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
				) WITHOUT ROWID;

				CREATE TABLE IF NOT EXISTS annotation (
					id INTEGER PRIMARY KEY,
					hash TEXT REFERENCES metadata(hash) ON DELETE CASCADE,
					storage TEXT NOT NULL,
					type INTEGER,
					page INTEGER,
					annotation BLOB,
					created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
					updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
				);
			`)

			console.log("start annotation storage")
			annotationStorage = new AnnotationStorage(db);


			console.log("instantiate managers")

			metadataManager = new MetadataManager(db);
			tagManager = new TagManager(db);
			tabManager = new TabManager(win, tabs, viewerFile, viewerPreload);

			console.log("change provider")

			providerManager.changeProvider(settingsManager.settings.providers.name)
		}
	})

	providerManager.createProvider();
}).catch(console.err)


app.on('window-all-close', () => {
	tabManager.close()
	providerManager.close()
	app.quit()
})

ipcMain.on('tabview-height', (event, height) => {
	if (tabManager !== null) {
		tabManager.height = height;
		tabManager._forceResize()
	}
})

ipcMain.handle("pdfjs-save-annotation", (event, annotation) => {
	const metadata = tabManager.getTabMetadata(event.sender)
	const saved = annotationStorage.save(annotation, metadata)

	saved.annotation = annotation
	tabManager.sendHome("main-new-annotation", { ...metadata, ...saved})

	return saved.id
})

ipcMain.on("pdfjs-update-annotation", (event, id, annotation) => {
	annotationStorage.update(id, annotation)
	tabManager.sendHome("main-update-annotation", { id, annotation })
})

ipcMain.handle("pdfjs-get-page-annotations", (event, pageIndex) => {
	const metadata = tabManager.getTabMetadata(event.sender)
	return annotationStorage.getPage(metadata.hash, pageIndex)
})

ipcMain.handle('home-delete-document', async (event, hash) => {
	const strings = localizationManager.getTranslations('dialogs').strings
	const metadata = metadataManager.getMetadata(hash)
	const converted = metadata !== undefined && isConverted(metadata.url, convertedDir)

	const { response } = await dialog.showMessageBox(tabManager._window, {
		type: 'question',
		title: strings.deleteDocumentTitle,
		message: strings.deleteDocumentMessage,
		detail: converted ? strings.deleteConvertedDetail : strings.deleteDocumentDetail,
		buttons: [strings.cancel, strings.delete],
		defaultId: 0,
		cancelId: 0
	});

	if (response === 1) {
		metadataManager.delete(hash)
		if (converted) await deleteConvertedFile(metadata.url)
	}

	return !!response
})


ipcMain.on('home-edit-title', async (event, hash, title) => {
	metadataManager.updateMetadata({
		where: {
			key: "hash",
			value: hash,
		},
		values: {
			title: title
		}
	})
})

ipcMain.on('home-reset-opened-at', async (event, hash) => {
	metadataManager.updateMetadata({
		where: {
			key: "hash",
			value: hash,
		},
		values: {
			opened_at: null
		}
	})
})


let deletingAllAnnotations = false

ipcMain.handle('home-delete-all-annotations', async () => {
	if (deletingAllAnnotations) return { status: 'pending' }
	deletingAllAnnotations = true
	try {
		const strings = localizationManager.getTranslations('dialogs').strings
		const { response } = await dialog.showMessageBox(tabManager._window, {
			type: 'warning',
			title: strings.deleteAllAnnotationsTitle,
			message: strings.deleteAllAnnotationsMessage,
			detail: strings.deleteAllAnnotationsDetail,
			buttons: [strings.cancel, strings.deleteAllAnnotationsButton],
			defaultId: 0,
			cancelId: 0
		})
		if (response !== 1) return { status: 'cancelled' }

		annotationStorage.deleteAll()
		tabManager.sendHome('main-delete-all-annotations')
		return { status: 'deleted' }
	} catch (error) {
		console.error('Failed to delete all stored annotations:', error)
		throw error
	} finally {
		deletingAllAnnotations = false
	}
})

ipcMain.handle('home-delete-annotation', async (event, id) => {
	const strings = localizationManager.getTranslations('dialogs').strings

	const { response } = await dialog.showMessageBox(tabManager._window, {
		type: 'question',
		title: strings.deleteAnnotationTitle,
		message: strings.deleteAnnotationMessage,
		buttons: [strings.cancel, strings.delete],
		defaultId: 0,
		cancelId: 0
	});

	if (response === 1) {
		annotationStorage.delete(id)
	}

	return !!response
})

ipcMain.on('pdfjs-delete-annotation', (event, id) => {
	annotationStorage.delete(id)
})

ipcMain.on('pdfjs-delete-comment', (event, id) => {
	const stored = annotationStorage.get(id)
	if (stored === undefined) return
	const annotation = stored.annotation

	delete annotation.popup 

	annotationStorage.update(id, annotation)

	tabManager.sendHome("main-delete-comment", { id })
})


ipcMain.on('home-edit-annotation-comment', async (event, id, comment) => {
	const stored = annotationStorage.get(id)
	if (stored === undefined) return
	const annotation = stored.annotation

	const left = annotation.rect[2] + 1;
	const top = annotation.rect[3];

	annotation.popup ??= {
	  contents: "",
	  deleted: false,
	  rect: [left, top - 100, left + 180, top],
	};

	annotation.popup.contents = comment;
	annotation.popup.deleted = false;
	annotationStorage.update(id, annotation)
})



ipcMain.on('home-create-tab', async (event, metadata, hash) => {

	metadata ??= { hash } 

	metadata = metadataManager.updateMetadata({
		where: {
			key: "hash",
			value: metadata.hash,
		},
		values: {
			opened_at: MetadataManager.getCurrentTimestamp()
		}
	})

	// clears preview so status code 431 is not returned in pdf.js
	const metadataClone = (({ preview, ...rest }) => rest)(metadata)

	metadata.data = Buffer.from(JSON.stringify(metadataClone), 'utf-8').toString('base64url')
	metadata.settings = settingsManager.getSettings();

	const key = await tabManager.createTab(metadata)
	tabManager.selectTab(key)
	if (metadata.preview) {
		tabManager.sendHome("main-document-opened", metadata)
	}
})

ipcMain.on('home-open-at-annotation', async (event, id) => {

	const annotation = annotationStorage.get(id, { include: ["annotation", "hash"]})
	if (annotation === undefined) return

	const metadata = metadataManager.getMetadata(annotation.hash)

	// clears preview so status code 431 is not returned in pdf.js
	const metadataClone = (({ preview, ...rest }) => rest)(metadata)

	metadata.annotation = annotation.annotation
	metadata.data = Buffer.from(JSON.stringify(metadataClone), 'utf-8').toString('base64url')
	metadata.settings = settingsManager.getSettings();

	const key = await tabManager.createTab(metadata)

	tabManager.selectTab(key)
	if (metadata.preview) {
		tabManager.sendHome("main-document-opened", metadata)
	}
})


ipcMain.on('home-save-settings', (event, key, settings) => {
	settingsManager.settings[key] = settings
	settingsManager.saveSettings()
})


ipcMain.handle('home-reset-theme-colors', () => settingsManager.resetThemeColors())


ipcMain.handle('home-get-settings', () => settingsManager.getSettings())

ipcMain.handle('muon-get-translations', (_, screen) => localizationManager.getTranslations(screen))
ipcMain.handle('home-save-language', (_, language) => localizationManager.saveLanguage(language))


ipcMain.handle('home-save-document', async (event, filepath) => {

	const filehash = await MetadataManager.hashFile(filepath)
	let metadata = metadataManager.getMetadata(filehash)

	if (metadata !== undefined) return metadata

	if (settingsManager.settings.providers.name === "local") {
		metadata = metadataManager.createMetadata({
			hash: filehash,
			title: path.parse(filepath).name,
			url: filepath,
			provider: "local",
		})
	}

	return metadata
})


ipcMain.handle('home-convert-url', async (event, url) => {
	if (typeof url !== 'string' || !isHttpUrl(url)) return { error: 'invalid-url' }
	if (conversion !== null) return { error: 'busy' }

	conversion = new AbortController()

	try {
		return await convertAndImport(url, conversion.signal)
	} finally {
		conversion = null
	}
})

ipcMain.on('home-cancel-conversion', () => conversion?.abort())

app.on('before-quit', () => conversion?.abort())

async function convertAndImport(url, signal) {
	const converted = await runConversion(url, signal)
	if (converted.error) return converted
	if (signal.aborted) return { error: 'cancelled' }

	try {
		const title = addressWithoutLogin(url)
		return { metadata: await importConverted({ bytes: converted.bytes, title, convertedDir, metadataManager }) }
	} catch (error) {
		console.error(new Error(`Could not store a page from ${new URL(url).origin}`, { cause: error }))
		return { error: 'failed' }
	}
}

async function runConversion(url, signal) {
	try {
		const options = settingsManager.settings.converters.url
		return { bytes: await converters.url.convert(url, options, signal) }
	} catch (error) {
		if (signal.aborted) return { error: 'cancelled' }

		// Load errors quote the whole address, so only the error code is kept.
		const cause = new Error(error.code ?? error.message)
		console.error(new Error(`Could not convert a page from ${new URL(url).origin}`, { cause }))
		return { error: 'failed' }
	}
}

function addressWithoutLogin(url) {
	const address = new URL(url)
	address.username = ''
	address.password = ''

	return address.href
}

async function deleteConvertedFile(file) {
	try {
		await removeConverted(file, convertedDir)
	} catch (error) {
		console.error(new Error(`Could not delete ${file}`, { cause: error }))
	}
}

function tagReply(result) {
	if (result.error) return result
	return { state: tagManager.getState() }
}

ipcMain.handle('home-get-tag-state', () => tagManager.getState())
ipcMain.handle('home-create-tag', (_, name, color) => tagReply(tagManager.createTag(name, color)))
ipcMain.handle('home-update-tag', (_, id, name, color) => tagReply(tagManager.updateTag(id, name, color)))
ipcMain.handle('home-delete-tag', (_, id) => tagReply(tagManager.deleteTag(id)))
ipcMain.handle('home-set-tag-assignment', (_, hash, id, assigned) => tagReply(tagManager.setAssignment(hash, id, assigned)))

ipcMain.handle('home-get-all-metadata', () => { 
	return metadataManager.getAllMetadata()
})


ipcMain.handle('home-get-all-annotations', () => { 
	return annotationStorage.listAnnotations()
})


ipcMain.handle('home-get-document', async () => {
	const strings = localizationManager.getTranslations('dialogs').strings
	const files = await dialog.showOpenDialog({
		properties: ['openFile'],
		filters: [
			{ name: strings.allFiles, extensions: ['pdf'] }
		]
	})

	return files.filePaths.length > 0 ? files.filePaths[0] : null;
})


ipcMain.handle('home-get-directory', async () => {
	return dialog.showOpenDialog({ 
		properties: ['openDirectory'], 
	})
})


ipcMain.once("home-is-ready", ()  => {
	tabManager.sendHome("main-load-recently-opened", metadataManager.getRecentlyOpened())
})


ipcMain.on('tabs-focus-tab', (event, key) => {
	tabManager.focusTab(key)
})


ipcMain.on('tabs-remove-tab', (event, key) => {
	tabManager.removeTab(key)
})


ipcMain.on('pdfjs-update-metadata', (event, metadata) => {
	metadataManager.updateMetadata({
		where: {
			key: "hash",
			value: metadata.hash
		},
		values: {
			pages: metadata.pages,
			title: metadata.title,
			preview: metadata.preview,
		}
	})

	if (metadata.preview) {
		tabManager.sendHome("main-document-opened", metadata)
	}
})













