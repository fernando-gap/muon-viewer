const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	onMetadata: (cb) => ipcRenderer.on('pdfjs-metadata', (_, value) => cb(value)),
	updateMetadata: (metadata) => ipcRenderer.send('pdfjs-update-metadata', metadata),
	saveAnnotation: (annotation, cb) => ipcRenderer.invoke('pdfjs-save-annotation', annotation).then(cb),
	updateAnnotation: (id, annotation) => ipcRenderer.send('pdfjs-update-annotation', id, annotation),
	getPageAnnotations: (pageIndex, cb) => ipcRenderer.invoke('pdfjs-get-page-annotations', pageIndex).then(cb),
	deleteAnnotation: (id) => ipcRenderer.send("pdfjs-delete-annotation", id),
	removeComment: (id) => ipcRenderer.send("pdfjs-delete-comment", id)
})
