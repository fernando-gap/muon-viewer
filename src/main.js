import { app, BaseWindow, WebContentsView, screen, ipcMain, dialog } from 'electron'

import path from 'node:path'
import fs from 'node:fs/promises'
import crypto from 'node:crypto'

app.setName("Muon")

var tabManager = null;

app.whenReady().then(() => {
	const win = new BaseWindow({ frame: false });

	const tabs = new WebContentsView({ 
		webPreferences: { 
			preload: path.join(import.meta.dirname, './tabs-preload.js')
		}
	});

	tabs.webContents.loadFile("./tabs/index.html")
	console.log(win.getContentSize())
	tabs.setBounds(screen.getPrimaryDisplay().bounds)
	win.contentView.addChildView(tabs)

	tabManager = new TabManager(win, tabs, "http://localhost:8888/web/viewer.html")
})
.catch(console.log)

app.on('window-all-close', () => {
	app.quit()
})

ipcMain.on('tabview-height', (event, height) => {
	if (tabManager !== null) {
		tabManager.height = height;
	}
})


ipcMain.on('home-create-tab', (event, metadata) => {
	const key = tabManager.createTab(metadata, true)
	tabManager.selectTab(key)
})


ipcMain.on('home-save-settings', async (event, key, settings) => {
	const settingsDir = path.join(app.getPath('userData'), 'muon')
	const settingsPath = path.join(settingsDir, 'settings.json')

	await fs.mkdir(settingsDir, { recursive: true })

	let currentSettings = defaultSettings()

	try {
		currentSettings = JSON.parse(await fs.readFile(settingsPath, { encoding: 'utf-8' }))
	} catch(err) {
		console.warn("settings.json is missing.")
	}

	currentSettings[key] = settings
	await fs.writeFile(settingsPath, JSON.stringify(currentSettings))
})

ipcMain.handle('home-get-settings', async () => {
	const settingsDir = path.join(app.getPath('userData'), 'muon')
	const settingsPath = path.join(settingsDir, 'settings.json')

	try {
		return JSON.parse(await fs.readFile(settingsPath, { encoding: 'utf-8' }))
	} catch(err) {
		return defaultSettings()
	}
})


ipcMain.handle('home-get-directory', async () => {
	return dialog.showOpenDialog({ properties: ['openDirectory'] })
})

ipcMain.on('tabs-focus-tab', (event, key) => {
	tabManager.focusTab(key)
})

ipcMain.on('tabs-remove-tab', (event, key) => {
	tabManager.removeTab(key)
})

function defaultSettings() {
	return {
		providers: {
			name: "local"
		}
	}
}

class TabManager {
	constructor(window, tabView, file) {
		this._height = 0;
		this._file = file;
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
	
	selectTab(key) {
		if (this.#setTab(key)) 
			this._tabView.webContents.send("main-select-tab", key);
	}

	focusTab(key) {
		this.#setTab(key)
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
			return true;
		}
		return false;
	}

	createTab(metadata, isURL) {
		const view = new WebContentsView();

		const key = crypto.randomUUID()

		if (isURL) {
			view.webContents.loadURL(this._file)
		} else {
			view.webContents.loadFile(this._file)
		}

		this._window.contentView.addChildView(view)
		this.tabs.set(key, view)

		this._tabView.webContents.send("main-create-tab", { ...metadata, key })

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
}
