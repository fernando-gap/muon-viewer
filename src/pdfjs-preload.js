const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	onMetadata: (cb) => ipcRenderer.on('pdfjs-metadata', (_, value) => cb(value)),
	updateMetadata: (metadata) => ipcRenderer.send('pdfjs-update-metadata', metadata)
})
