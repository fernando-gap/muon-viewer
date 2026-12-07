const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
	getTagState: () => ipcRenderer.invoke('home-get-tag-state'),
	createTag: (name, color) => ipcRenderer.invoke('home-create-tag', name, color),
	updateTag: (id, name, color) => ipcRenderer.invoke('home-update-tag', id, name, color),
	deleteTag: (id) => ipcRenderer.invoke('home-delete-tag', id),
	setTagAssignment: (hash, id, assigned) => ipcRenderer.invoke('home-set-tag-assignment', hash, id, assigned),
	getTranslations: (screen) => ipcRenderer.invoke('muon-get-translations', screen),
	saveLanguage: (language) => ipcRenderer.invoke('home-save-language', language),
	createAndSelectTab: (metadata, hash) => ipcRenderer.send('home-create-tab', metadata, hash),
	saveSettings: (key, settings) => ipcRenderer.send("home-save-settings", key, settings),
	resetThemeColors: () => ipcRenderer.invoke("home-reset-theme-colors"),
	deleteAllAnnotations: () => ipcRenderer.invoke("home-delete-all-annotations"),
	getDirectory: (cb) => ipcRenderer.invoke("home-get-directory").then(cb),
	getSettings: (cb) => ipcRenderer.invoke("home-get-settings").then(cb),
	getDocument: (cb) => ipcRenderer.invoke("home-get-document").then(cb),
	saveDocument: (filepath, cb) => ipcRenderer.invoke("home-save-document", filepath).then(cb),
	convertUrl: (url) => ipcRenderer.invoke("home-convert-url", url),
	cancelConversion: () => ipcRenderer.send("home-cancel-conversion"),
	onMetadata: (cb) => ipcRenderer.on("main-metadata", (_, event, metadata) => cb(event, metadata)),
	IamReady: () => ipcRenderer.send("home-is-ready"), // TODO: check what this weird function does
	getAllMetadata: (cb) => ipcRenderer.invoke("home-get-all-metadata").then(cb),
	getAllAnnotations: (cb) => ipcRenderer.invoke("home-get-all-annotations").then(cb),
	editTitle: (hash, title) => ipcRenderer.send("home-edit-title", hash, title),
	deleteDocument: (hash, cb) => ipcRenderer.invoke("home-delete-document", hash).then(cb),
	editAnnotationComment: (id, comment) => ipcRenderer.send("home-edit-annotation-comment", id, comment),
	deleteAnnotation: (id, cb) => ipcRenderer.invoke("home-delete-annotation", id).then(cb),
	openAtAnnotation: (id) => ipcRenderer.send('home-open-at-annotation', id),
	resetOpenedAt: (hash) => ipcRenderer.send('home-reset-opened-at', hash)
})
