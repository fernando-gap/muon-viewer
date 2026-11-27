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
	  
		addMenu({ 
			name: "🗄️ Annotation Storage",
			...preferencesMenu
		})
	  
		addMenu({
			name: "🎨 Theme",
			...preferencesMenu
		}, (options) => {

			const createColorInput = (id, label, defaultColor, saveCallback) => {
				const t = createTemplate(`
					<div class="theme-container" id="${id}">
						<div class="theme-label">${label}</div>
						<div class="color-wrapper">	
							<input type="color" value="${defaultColor}" class="color-input">
							<div style="padding: 3px; cursor: default">${defaultColor}</div>
						</div>
					</div>
				`)

				t.querySelector('input[type="color"').addEventListener("change", saveCallback)
				t.querySelector('input[type="color"').addEventListener("input", (e) => {
					const val = document.querySelector(`#${id} > div > div`)
					val.contentEditable = false
					val.textContent = e.target.value
				})

				t.querySelector(`#${id} > div > div`).addEventListener("dblclick", (e) => {
					e.toElement.contentEditable = true;
					e.toElement.focus()
				})

				t.querySelector(`#${id} > div > div`).addEventListener("input", (e) => {
					if (e.inputType === "deleteContentBackward") return;

					const color = document.querySelector(`#${id} > div > input[type="color"]`)
					const maxSize = 7
					const allowed = 'abcdefABCDEF0123456789#'

					e.target.textContent = e.target.textContent.replaceAll("##", "#")


					if (!e.target.textContent.startsWith('#')) {
						if (e.target.textContent.indexOf('#') > 0) {
							e.target.textContent = e.target.textContent.slice(1)
						} else {
							e.target.textContent = ''
						}
					} else if (e.target.textContent.length > maxSize) {
						e.target.textContent = e.target.textContent.slice(0, maxSize)

					} else {
						for (const c of e.target.textContent) {
							if (~allowed.indexOf(c)) continue
							e.target.textContent = e.target.textContent.slice(0, e.target.textContent.indexOf(c))
						}
						color.value = e.target.textContent.padEnd(7, '0');
					}
				})

				t.querySelector(`#${id} > div > div`).addEventListener("blur", (e) => {
					const color = document.querySelector(`#${id} > div > input[type="color"]`)

					e.target.contentEditable = false;

					if (e.target.textContent === '') {
						color.value = defaultColor.padEnd(7, '0')
					} else {
						color.value = e.target.textContent.padEnd(7, '0')
					}


					e.target.textContent = e.target.textContent.padEnd(7, '0')
					saveCallback({ target: { value: e.target.textContent.padEnd(7, '0') }})
				})


				t.querySelector(`#${id} > div > div`).addEventListener("keydown", (e) => {
					if (e.key === "Enter") {
						e.target.blur()
					}
				})


				return t
			}

			const pageInputs = [
				createColorInput("theme-bg", "Background", options.settings.theme.page.background, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.page.background = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

				createColorInput("theme-fg", "Foreground", options.settings.theme.page.foreground, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.page.foreground = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

			]

			const colorInputs = [
				createColorInput("theme-color-1", "Color 1", options.settings.theme.highlight.yellow, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.highlight.yellow = e.target.value
					settingsTheme.highlight.yellow_HCM = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

				createColorInput("theme-color-2", "Color 2", options.settings.theme.highlight.green, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.highlight.green = e.target.value
					settingsTheme.highlight.green_HCM = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

				createColorInput("theme-color-3", "Color 3", options.settings.theme.highlight.blue, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.highlight.blue = e.target.value
					settingsTheme.highlight.blue_HCM = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

				createColorInput("theme-color-4", "Color 4", options.settings.theme.highlight.pink, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.highlight.pink = e.target.value
					settingsTheme.highlight.pink_HCM = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),

				createColorInput("theme-color-4", "Color 5", options.settings.theme.highlight.red, (e) => {
					const settingsTheme = { ...options.settings.theme }
					settingsTheme.highlight.red = e.target.value
					settingsTheme.highlight.red_HCM = e.target.value
					window.electron.saveSettings("theme", settingsTheme)
				}),
			]

			const t = createTemplate(`
				<h1>Theme</h1>
				<h3>Page Colors</h3>
				<div class="theme-wrapper" id="theme-page-colors"></div>
				<h3>Highlight Colors</h3>
				<div class="theme-wrapper" id="theme-highlight-colors"></div>
			`)

			for (const input of pageInputs) {
				t.getElementById("theme-page-colors").append(input)
			}

			for (const input of colorInputs) {
				t.getElementById("theme-highlight-colors").append(input)
			}

			options.contentEl.append(t)

		})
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




