
function createTemplate(html) {
	const t = document.createElement("template")
	t.innerHTML = html
	return t.content
}


function addMenu(options, addContentCallback) {
	const parentSidebarEl = document.getElementById(options.parentSidebarId);
	const parentContentEl = document.getElementById(options.parentContentId);

	const sidebarTag = options.sidebarTag || "div"
	const contentTag = options.contentTag || "div"

	const sidebarEl = document.createElement(sidebarTag)
	const contentEl = document.createElement(contentTag)

	sidebarEl.textContent = options.name;

	sidebarEl.classList.add(options.sidebarClass)
	if (options.show) sidebarEl.classList.add(options.sidebarSelectedClass)

	contentEl.classList.add(options.contentClass, options.show ? "box-shown" : "box-hidden")

	parentSidebarEl.append(sidebarEl)
	parentContentEl.append(contentEl)

	options = { contentEl, sidebarEl, ...options}

	if (addContentCallback !== undefined)
		addContentCallback(options)
	
	sidebarEl.addEventListener("click", () => {
		selectSidebar(options)
	})
}

function addDropdown(options, addContentCallback) {
	const parentSidebarEl = document.getElementById(options.parentSidebarId);
	const parentContentEl = document.getElementById(options.parentContentId);

	const sidebarTag = options.sidebarTag || "option"
	const contentTag = options.contentTag || "div"

	const sidebarEl = document.createElement(sidebarTag)
	sidebarEl.value = options.value

	const contentEl = document.createElement(contentTag)
	contentEl.id = `${options.parentContentId}-${options.value}`

	sidebarEl.textContent = options.name;

	sidebarEl.classList.add(options.sidebarClass)
	if (options.show) sidebarEl.classList.add(options.sidebarSelectedClass)

	contentEl.classList.add(options.contentClass, options.show ? "box-shown" : "box-hidden")

	parentSidebarEl.append(sidebarEl)
	parentContentEl.append(contentEl)

	options = { contentEl, sidebarEl, ...options}

	if (addContentCallback !== undefined)
		addContentCallback(options)

	if (parentSidebarEl.onchange == null) {
		parentSidebarEl.onchange = (e) => {
			selectDropdown({ ...options, id: `${options.parentContentId}-${e.target.value}` })
		}
	}
}

function selectDropdown(options) {
	const contentEls = document.querySelectorAll("." + options.contentClass);
	const contentToBeShown = document.getElementById(options.id)

	for (const el of contentEls) {
		el.classList.remove("box-shown")
		el.classList.add("box-hidden")
	}

	contentToBeShown.classList.remove("box-hidden")
	contentToBeShown.classList.add("box-shown")
}


function selectSidebar(options) {
		const contentEls = document.querySelectorAll("." + options.contentClass);
		const sidebarEls = document.querySelectorAll("." + options.sidebarClass);

		for (const el of contentEls) {
			el.classList.remove("box-shown")
			el.classList.add("box-hidden")
		}

		for (const el of sidebarEls) {
			el.classList.remove(options.sidebarSelectedClass)
		}

		options.contentEl.classList.remove("box-hidden")
		options.contentEl.classList.add("box-shown")
		options.sidebarEl.classList.add(options.sidebarSelectedClass)
}


window.addEventListener("DOMContentLoaded", () => {
	document.getElementById("test").addEventListener("click", () => {
		const metadata = {
			title: "hello world this is crazy",
			url: "somewhere.pdf"
		}
		window.electron.createAndSelectTab(metadata)
	})

	const preferencesButton = document.getElementById("button-preferences");
	preferencesButton.addEventListener("click", () => {
		const preferencesDialog = document.getElementById("dialog-preferences")

		preferencesDialog.show();
	})


	window.electron.getSettings((settings) => {
		const preferencesMenu = {
			parentSidebarId: "sidebar-preferences", 
			parentContentId: "container-preferences", 
			sidebarClass: "sidebar-preferences-item", 
			contentClass: "content-preferences",
			sidebarSelectedClass: "sidebar-preferences-selected",
			settings: settings
		}

		createProviders(preferencesMenu)
	  
		addMenu({ 
			name: "🗄️ Annotation Storage",
			...preferencesMenu
		})
	  
		addMenu({
			name: "🎨 Theme",
			...preferencesMenu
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
			console.log('hello')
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
