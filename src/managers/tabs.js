import crypto from 'node:crypto'
import path from 'node:path'

import { WebContentsView, screen } from 'electron'

export class TabManager {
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
				preload: path.join(import.meta.dirname, '../preload/home.js')
			}
		});

		home.webContents.loadFile(path.join(import.meta.dirname, "../ui/home/index.html"))
		window.contentView.addChildView(home)
		this.tabs.set("home", home)
		
		this._currentTab = home

		this._window.contentView.on("bounds-changed", () => this._forceResize())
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

		if (this._height > 0) {
			this._tabView.setBounds({
				width, x: 0,
				height: this._height,
				y: 0
			})
		}

		if (process.platform === "win32") {
			this._window.setTitleBarOverlay({
				height: Math.round(this._height)
			})
		}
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
