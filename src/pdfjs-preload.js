const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	onMetadata: (cb) => ipcRenderer.on('pdfjs-metadata', (_, value) => cb(value)),
})
