const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	createAndSelectTab: (metadata) => ipcRenderer.send('home-create-tab', metadata),
	saveSettings: (key, settings) => ipcRenderer.send("home-save-settings", key, settings),
	getDirectory: (callback) => ipcRenderer.invoke("home-get-directory").then(callback),
	getSettings: (callback) => ipcRenderer.invoke("home-get-settings").then(callback)
})
