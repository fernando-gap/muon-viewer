import { createThemePreferences } from './preferences/theme.js'
import { createAnnotationPreferences } from './preferences/annotation.js'
import { createRecentlyOpen } from './sidebar/recently-opened.js'
import { createDocumentSearch } from './sidebar/document-search.js'
import { createHighlightSearch } from './sidebar/highlight-search.js'
import { createTemplate, addDropdown, addMenu, selectSidebar } from './utils.js'

window.addEventListener("DOMContentLoaded", () => {

	window.electron.getSettings((settings) => {

		const preferencesMenu = {
			parentSidebarId: "sidebar-preferences", 
			parentContentId: "container-preferences", 
			sidebarClass: "sidebar-preferences-item", 
			contentClass: "content-preferences",
			sidebarSelectedClass: "sidebar-preferences-selected",
			settings: settings
		}

		const sidebarIcon = {
			parentSidebarId: "sidebar-icon-parent", 
			parentContentId: "sidebar-icon-container", 
			sidebarClass: "sidebar-icon", 
			contentClass: "sidebar-icon-content",
			sidebarSelectedClass: "sidebar-icon-selected",
			settings: settings
		}

		createRecentlyOpen(sidebarIcon)
		createDocumentSearch(sidebarIcon)
		createHighlightSearch(sidebarIcon)

		addMenu({
			name: "⚙️",
			sidebarId: "sidebar-icon-configuration",
			listener: (event, options) => {
				const preferencesDialog = document.getElementById("dialog-preferences")
				preferencesDialog.showModal();
			},
			...sidebarIcon
		}, (options) => {
			const preferencesDialog = document.getElementById("dialog-preferences")
			preferencesDialog.addEventListener("close", () => {
				selectSidebar({ ...options, sidebarEl: options.prevSidebar })
			})
		})

		createProviders(preferencesMenu)
	  
		createAnnotationPreferences(preferencesMenu)
	  
		createThemePreferences(preferencesMenu)
	})
}) 


function createProviders(options) {

	const createContent = (options) => {
		const t = createTemplate(`
			<h2 style="margin-top: 0">PDF Providers</h2>
			<label for="providers-select" class="providers-label">Provider</label>
			<select id="providers-select"></select>
			<div id="providers-content"></div>
		`)

		const selectMenu = {
			parentSidebarId: "providers-select", 
			parentContentId: "providers-content", 
			sidebarClass: "providers-sidebar", 
			contentClass: "providers-content",
			sidebarSelectedClass: "providers-selected",
			sidebarTag: "option",
			settings: options.settings
		}

		options.contentEl.append(t)

		createLocalProvider(selectMenu)
		createDriveProvider(selectMenu)

	}

  	addMenu({
  		name: "📄 PDF Providers", 
  		show: true,
  		...options
  	}, createContent)

}

function createLocalProvider(options) {
	const createContent = (options) => {

		const value = options.settings.providers.path;

		const checked = options.settings.providers.name === "local" 
						&& options.settings.providers.recursive
						? "checked"
						: "";

		const t = createTemplate(`
			<label for="providers-local-input-path" class="providers-label" 
					style="margin-top: 20px">PDF Folder</label>
			<div style="display: flex;">
				<input id="providers-local-input-path" value="${value || ""}" readonly />
				<button id="providers-local-button">Browse...</button>
			</div>
			<div style="margin-top: 10px;">
				<input type="checkbox" id="providers-local-checkbox" ${checked}>
				<label for="providers-local-checkbox">Include PDFs in sub-folders</label>
			</div>
		`);

		t.getElementById("providers-local-button").addEventListener("click", () => {
			window.electron.getDirectory((path) => {
				const inputEl = document.getElementById("providers-local-input-path")
				const inputPath = path.filePaths[0] || ""
				inputEl.value = inputPath

				window.electron.saveSettings("providers", { 
					...options.settings.providers, path: inputPath
				})
			})
		})

		t.getElementById("providers-local-checkbox").addEventListener("change", (e) => {
			window.electron.saveSettings("providers", { 
				...options.settings.providers, recursive: e.target.checked
			})
		})

		options.contentEl.append(t)
	}

	addDropdown({
		name: "Local",
		show: options.settings.providers.name === "local" ? true : false,
		value: "local",
		...options
	}, createContent)
}

function createDriveProvider(options) {

	const createContent = (options) => {
		const select = document.createElement("div")
		select.textContent = "world"
		options.contentEl.append(select)
	}

	addDropdown({
		name: "Google Drive",
		show: options.settings.providers.name === "drive" ? true : false,
		value: "drive",
		...options
	}, createContent)
} 




