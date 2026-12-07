const { ipcRenderer, contextBridge } = require('electron')

window.addEventListener("DOMContentLoaded", () => {
	
	const html = document.getElementsByTagName("html").item(0)

	const observer = new ResizeObserver(() => {
		const height = html.getBoundingClientRect().height
		ipcRenderer.send("tabview-height", height)
	})

	observer.observe(html, { box: "border-box" });
})


contextBridge.exposeInMainWorld('electron', {
	getTranslations: (screen) => ipcRenderer.invoke('muon-get-translations', screen),
	focusTab: (key) => ipcRenderer.send("tabs-focus-tab", key),
	removeTab: (key) => ipcRenderer.send("tabs-remove-tab", key),
	onCreateTab: (cb) => ipcRenderer.on("main-create-tab", (_, value) => cb(value)),
	onSelectTab: (cb) => ipcRenderer.on("main-select-tab", (_, value) => cb(value)),
})
