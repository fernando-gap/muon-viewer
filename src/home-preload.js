const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	createAndSelectTab: (metadata) => ipcRenderer.send('home-create-tab', metadata),
	saveSettings: (key, settings) => ipcRenderer.send("home-save-settings", key, settings),
	getDirectory: (callback) => ipcRenderer.invoke("home-get-directory").then(callback),
	getSettings: (callback) => ipcRenderer.invoke("home-get-settings").then(callback),
	getDocument: (callback) => ipcRenderer.invoke("home-get-document").then(callback),
	saveDocument: (filepath, callback) => ipcRenderer.invoke("home-save-document", filepath).then(callback),
	onMetadata: (cb) => ipcRenderer.on("main-metadata", (_, event, metadata) => cb(event, metadata)),
	IamReady: () => ipcRenderer.send("home-is-ready"),
	getAllMetadata: (cb) => ipcRenderer.invoke("home-get-all-metadata").then(cb),
	getAllAnnotations: (cb) => ipcRenderer.invoke("home-get-all-annotations").then(cb),
})
