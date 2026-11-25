import { app, BaseWindow, WebContentsView, screen, ipcMain, dialog, utilityProcess } from 'electron'

import path from 'node:path'
import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import crypto from 'node:crypto'
import stream from 'node:stream/promises'
import { DatabaseSync } from 'node:sqlite'

app.setName("Muon")


var tabManager = null;
var settingsManager = null;
var metadataManager = null;
var providerManager = null;
var annotationStorage = null;

app.whenReady().then(async () => {

	const settingsDir = path.join(app.getPath('userData'), 'muon')
	const settingsPath = path.join(settingsDir, 'settings.json')
	const databasePath = path.join(settingsDir, 'muon.db')

	const viewerFile = path.join(import.meta.dirname, './pdfjs/web/viewer.html');
	const viewerPreload = path.join(import.meta.dirname, './pdfjs-preload.js');

	settingsManager = new SettingsManager(settingsPath, settingsDir);
	await settingsManager.getSettings();

	providerManager = new ProviderManager({
		providerPath: path.join(import.meta.dirname, "providers", "entry.js"),
		provider: settingsManager.settings.providers.name,
		onPort: (url) => {
			settingsManager.settings.providers.url = url;
			console.log("provider:", url)
		},
		onReady: () => {
			console.log("create window")

			const win = new BaseWindow({ frame: false });

			console.log("create tabs view")

			const tabs = new WebContentsView({ 
				webPreferences: { 
					preload: path.join(import.meta.dirname, './tabs-preload.js')
				}
			});


			tabs.webContents.loadFile("./tabs/index.html")
			tabs.setBounds(screen.getPrimaryDisplay().bounds)
			win.contentView.addChildView(tabs)


			console.log("connect to database")

			const db = new DatabaseSync(databasePath);

			db.exec(`
				CREATE TABLE IF NOT EXISTS metadata (
					hash  PRIMARY KEY,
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
					hash REFERENCES metadata(hash),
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
	}
})

ipcMain.handle("pdfjs-save-annotation", (event, annotation) => {
	const metadata = tabManager.getTabMetadata(event.sender)
	const saved = annotationStorage.save(annotation, metadata)
	return saved.id
})

ipcMain.on("pdfjs-update-annotation", (event, id, annotation) => {
	annotationStorage.update(id, annotation)
})

ipcMain.handle("pdfjs-get-page-annotations", (event, pageIndex) => {
	const metadata = tabManager.getTabMetadata(event.sender)
	return annotationStorage.getPage(metadata.hash, pageIndex)
})



ipcMain.on('home-create-tab', async (event, metadata) => {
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
	metadata.settings = await settingsManager.getSettings();

	const key = await tabManager.createTab(metadata)
	tabManager.selectTab(key)
	if (metadata.preview) {
		tabManager.sendHome("main-document-opened", metadata)
	}
})


ipcMain.on('home-save-settings', async (event, key, settings) => {
	settingsManager.settings[key] = settings
	await settingsManager.saveSettings()
})


ipcMain.handle('home-get-settings', async () => { 
	return settingsManager.getSettings()
})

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

ipcMain.handle('home-get-all-metadata', () => { 
	return metadataManager.getAllMetadata()
})

ipcMain.handle('home-get-all-annotations', () => { 
	return annotationStorage.listAnnotations()
})





ipcMain.handle('home-get-document', async () => {
	const files = await dialog.showOpenDialog({
		properties: ['openFile'],
		filters: [
			{ name: 'All files', extensions: ['pdf'] }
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

class TabManager {
	constructor(window, tabView, file, preload) {
		this._height = 0;
		this._file = file;
		this._preload = preload;
		this._window = window;
		this._tabView = tabView;
		this._screenBounds = screen.getPrimaryDisplay().bounds;

		this.tabs = new Map();

		const home = new WebContentsView({
			webPreferences: {
				preload: path.join(import.meta.dirname, './home-preload.js')
			}
		});

		home.webContents.loadFile("./home/index.html")
		window.contentView.addChildView(home)
		this.tabs.set("home", home)
		
		this._currentTab = home

		this._window.on("resize", () => this._forceResize())
	}

	set height(value) {
		if (this._height != value) {
			this._height = value;
		}
	}

	getTabMetadata(tab) {
		for (const [_, value] of this.tabs) {
			if (tab === value.webContents) return value.metadata;
		}
	}
	
	selectTab(key) {
		if (this.#setTab(key))  {
			this._tabView.webContents.send("main-select-tab", key);
		}
	}

	focusTab(key) {
		this.#setTab(key)
	}

	sendHome(event, data) {
		this.tabs.get("home").webContents.send("main-metadata", event, data)
	}

	_forceResize() {
		const [width, height] = this._window.getContentSize();
		this._currentTab.setBounds({
			width, x: 0,
			height: Math.max(0, height - this._height),
			y: this._height
		})
	}

	#setTab(key)  {
		if (this.tabs.has(key)) {
			this._currentTab.setVisible(false);

			const tab = this.tabs.get(key)
			tab.setVisible(true);

			this._currentTab = tab;

			this._forceResize();

			return true;
		}
		return false;
	}

	async createTab(metadata) {
		const view = new WebContentsView({
			webPreferences: {
				preload: this._preload
			}
		});

		view.metadata = metadata;

		const key = crypto.randomUUID()

		await view.webContents.loadFile(this._file)

		this._window.contentView.addChildView(view)
		this.tabs.set(key, view)

		view.webContents.send("pdfjs-metadata", { ...metadata })
		this._tabView.webContents.send("main-create-tab", { ...metadata, tabKey: key })

		return key
	}

	removeTab(key) {
		
		// keep home and at least one tab open
		if (this.tabs.size === 1 || key === "home") return;

		if (this.tabs.has(key)) {

			const tab = this.tabs.get(key)

			if (tab !== this._currentTab) {
				this._window.contentView.removeChildView(tab);
				tab.webContents.close();
				this.tabs.delete(key)
				return;
			}

			const tabs = this.tabs.keys().toArray();
			const index = tabs.indexOf(key)

			this.selectTab(tabs[index-1])

			this._window.contentView.removeChildView(tab);
			tab.webContents.close();
			this.tabs.delete(key)
		}
	}

	close() {
		for (const tab of this.tabs) {
			tab.webContents.close()
		}
	}
}


class SettingsManager {

	constructor(path, dir) {
		this._path = path;
		this._dir = dir
		this.settings = null;
	}

	async getSettings() {
		if (this.settings !== null) return this.settings;

		let settings = this.settings;

		try {
			settings = JSON.parse(await fs.readFile(this._path, { encoding: 'utf-8' }))
		} catch(err) {
			settings = this.defaultSettings();
		}

		this.settings = settings;

		return settings
	}

	async saveSettings() {
		await fs.mkdir(this._dir, { recursive: true })
		await fs.writeFile(this._path, JSON.stringify(this.settings))
	}

	defaultSettings() {
		return {
			providers: {
				name: "local"
			}
		}
	}
}

class MetadataManager {
	constructor(db) {
		this._db = db
	}

	createMetadata(options) {

		const columns = []
		const values = []

		for (const key of Object.keys(options)) {
			columns.push(key)
			values.push(":" + key)
		}

		const insert = this._db.prepare(`
			INSERT INTO metadata (${columns.join()})
			VALUES (${values.join()})
			RETURNING *
		`)

		return insert.get(options)
	}

	getMetadata(hash) {
		return this._db.prepare("SELECT * FROM metadata WHERE hash = :hash ").get({ hash })
	}

	getAllMetadata() {
		return this._db.prepare("SELECT * FROM metadata").all()
	}

	getRecentlyOpened() {
		return this._db.prepare(`
			SELECT * FROM metadata
			WHERE opened_at IS NOT NULL 
			ORDER BY opened_at DESC LIMIT 20;
		`).all()
	}

	updateMetadata(options) {
		
		const setValues = []
		const prepared = {}

		for (const [key, value] of Object.entries(options.values)) {
			setValues.push(`${key} = :${key}`)
			prepared[key] = value;
		}


		const update = this._db.prepare(`
			UPDATE metadata
			SET ${setValues.join()}
			WHERE ${options.where.key} = '${options.where.value.replaceAll("'", "''")}'
			RETURNING *;
		`)

		return update.get(prepared)
	}

	static async hashFile(filePath) {
	  const hash = crypto.createHash('sha256');
	  await stream.pipeline(createReadStream(filePath), hash);
	  return hash.digest('hex');
	}

	static getCurrentTimestamp() {
		return new Date().toISOString().slice(0, 19).replace('T', ' ');
	}
}


class ProviderManager {

	constructor(options) {
		this._host = "localhost"
		this._port = null;


		options.onReady ||= (() => {});
		options.onPort ||= (() => {});

		this.options = options
	}

	createProvider() {
		this._provider = utilityProcess.fork(this.options.providerPath, [], { stdio: "pipe" });

		this._provider.stdout.on("data", chunk => console.log("provider:", chunk.toString()));
		this._provider.stderr.on("data", chunk => console.error("provider error:", chunk.toString()));
		this._provider.on("exit", code => console.log("provider exit:", code));

		this._provider.on("message", (message) => {
			if (message.type === "port") {
				this._port = message.port
				this.options.onPort(this.url)
			} else if (message.type === "ready") {
				this.options.onReady();
			}
		})
	}

	changeProvider(provider) {
		this._provider.postMessage({ type: "change", provider: provider })
	}

	get url () {
		return `http://${this._host}:${this._port}`
	}

	close() {
		this._provider.kill()
	}
}


class AnnotationStorage {
	constructor(db) {
		this._db = db
	}

	save(annotation, metadata)  {
		console.log(annotation)
		const prepare = this._db.prepare(`
			INSERT INTO annotation (hash, storage, type, page, annotation)
			VALUES (:hash, :storage, :type, :page, :annotation)
			RETURNING *;
		`)

		return prepare.get({
			hash: metadata.hash,
			storage: "local",
			type: annotation.annotationType,
			page: annotation.pageIndex,
			annotation: JSON.stringify(annotation)
		})
	}

	update(id, annotation)  {
		const prepare = this._db.prepare(`
			UPDATE annotation 
			SET annotation = :annotation, updated_at = :updated_at
			WHERE id = :id
		`)

		prepare.run({
			id: id,
			annotation: JSON.stringify(annotation),
			updated_at: MetadataManager.getCurrentTimestamp()
		})
	}

	getPage(hash, pageIndex) {
		return this._db.prepare(`
			SELECT * FROM annotation
			WHERE hash = :hash and page = :page
		`).all({
			hash: hash,
			page: pageIndex,
		})
	}

	listAnnotations() {
		return this._db.prepare(`
			SELECT * FROM annotation a
			JOIN metadata m ON a.hash = m.hash
		`).all().map(row => ({ ...row, annotation: JSON.parse(row.annotation)}))
	}
}
