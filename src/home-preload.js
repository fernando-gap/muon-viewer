const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	createAndSelectTab: (metadata) => ipcRenderer.send('home-create-tab', metadata)
})
