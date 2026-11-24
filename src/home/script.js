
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
	if (options.sidebarId) sidebarEl.id = options.sidebarId

	sidebarEl.classList.add(options.sidebarClass)
	if (options.show) sidebarEl.classList.add(options.sidebarSelectedClass)

	contentEl.classList.add(options.contentClass, options.show ? "box-shown" : "box-hidden")

	parentSidebarEl.append(sidebarEl)
	parentContentEl.append(contentEl)

	options = { contentEl, sidebarEl, ...options}


	sidebarEl.addEventListener("click", (event) => {

		options.prevSidebar = selectSidebar(options);

		if (options.listener !== undefined) {
			options.listener(event, options)
		} else {
			selectSidebarContent(options)
		}
	})

	if (addContentCallback !== undefined)
		addContentCallback(options)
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

function selectSidebarContent(options) {
	const contentEls = document.querySelectorAll("." + options.contentClass);
	const previousContentEl = document.querySelector(`.${options.contentClass}.box-shown`)

	for (const el of contentEls) {
		el.classList.remove("box-shown")
		el.classList.add("box-hidden")
	}

	options.contentEl.classList.remove("box-hidden")
	options.contentEl.classList.add("box-shown")

	return previousContentEl;
}

function selectSidebar(options) {
	const sidebarEls = document.querySelectorAll("." + options.sidebarClass);
	const previousSidebarEl = document.querySelector("." + options.sidebarSelectedClass)

	for (const el of sidebarEls) {
		el.classList.remove(options.sidebarSelectedClass)
	}

	options.sidebarEl.classList.add(options.sidebarSelectedClass)

	return previousSidebarEl;
}

function formatDate(date) {
	const docDate = new Date(date);
	const current = new Date();

	if (current.toLocaleDateString() === docDate.toLocaleDateString()) {
		return "Today"
	} 

	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	if (docDate.toDateString() === yesterday.toDateString())
		return "Yersteday";


	const month = docDate.toLocaleString("en-US", { month: "short" });
	return `${docDate.getDate()} ${month}. ${docDate.getFullYear()}`;

}


window.addEventListener("DOMContentLoaded", () => {
//	document.getElementById("test").addEventListener("click", () => {
//		const metadata = {
//			title: "hello world this is crazy",
//			url: "somewhere.pdf"
//		}
//		window.electron.createAndSelectTab(metadata)
//	})
	//

//window.electron = {
//	getSettings: (callback) => {
//		callback({
//			providers: {
//
//			}
//		})
//	}
//}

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


		addMenu({ 
			name: "🖍️",
			...sidebarIcon
		}, (options) => {
			const t = createTemplate(`
				<div id="content-search-container">
					<div class="content-search-header">
						<h2>Highlights</h2>
						<input 
							type="input" 
							id="content-highlight-input"
							class="content-search-input" 
							placeholder="🔍 Search highlights..."
						/>
						
						<div style="flex-grow: 1">
							<div style="display: flex;">
								<button popovertarget="highlight-search-dropdown" class="highlight-button-dropdown">
									<span>All Documents</span>
									<span class="chevron">⌄</span>
								</button>
								<div id="highlight-search-dropdown" popover="auto">
									<div class="dropdown-content dropdown-scroll">
										<input type="search" placeholder="Find document..." id="find-document">
										<button data-document-id="" id="all-documents">
											<span>✔️</span>
											<span>All documents</span>
										</button>
										<div class="dropdown-scroll">
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
											<button class="dropdown-list">
												<span class="visibility-hidden">✔️</span>
												<span>The linux programming interface 2nd</span>
											</button>
										</div>
									</div>
								</div>
							</div>
						</div>

						<select class="content-highlight-filter-date">
							<option>Newest first</option>
						</select>
					</div>
					</div>
					<div class="content-table-scroll">
						<table class="content-table">
							<colgroup>
								<col style="width: 40%">
								<col style="width: 40%">
								<col style="width: 20%">
							</colgroup>

							<thead>
								<tr>
									<th scope="col">Highlight</th>
									<th scope="col">Comment</th>
									<th scope="col">Source</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td>
										<p class="content-highlight-column">
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
										</p>
										<button class="showmoreless">Show more</button>
									</td>
									<td>
										<p class="content-highlight-column">
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
											A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste
										</p>
										<button class="showmoreless">Show more</button>
									</td>
									<td>
										<p class="content-highlight-column">The linux programming interface</p>
										<div class="content-highlight-date">Page 84 · 19 Nov 2026</div>
											
									</td>
								</tr>
								<tr>
									<td>
										<p>A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste</p>
									</td>
									<td>test</td>
									<td>test</td>
								</tr>
								<tr>
									<td>
										<span>A very long title for pdf -- Anasarchive astuhaoesuh oenstuh osntuh onste</span>
									</td>
									<td>test</td>
									<td>test</td>
								</tr>
							</div>
						</tbody>
					</table>
				</div>
			`)

			options.contentEl.append(t)

		})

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
		})

		
		// query documents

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


function createRecentlyOpen(options) {

	const createPreview = (metadata) => {
		const t = createTemplate(`
			<div class="content-recent-size" id="recent-${metadata.hash}">
				<img class="content-recent-preview" src="${metadata.preview}">
				<div style="display: flex; align-items: center; justify-content: center; gap: 2px;">
					<div class="content-recent-icon">📄</div>
					<div class="content-recent-title">${metadata.title}</div>
				</div>
			</div>
		`)

		t.querySelector("img").addEventListener("click", (e) => {
			console.log(e, e.target)
			const hash = e.target.parentElement.id.split("-")[1]
			window.electron.createAndSelectTab({ hash })		
		})

		return t
	}
	
	const createContent = (options) => {
		const t = createTemplate(`
			<div style="display: flex; align-items: flex-end; gap: 12px">
				<h2 style="margin: 0; padding: 0; font-weight: normal;">Recently Opened</h2>
				<button id="open-document">
					<span>📁</span>
					<span class="open-document">Open a document ...</span>
				</button>
			</div>

			<div class="content-recent-opened" id="content-recent-opened"></div>
		`)

		t.getElementById("open-document").addEventListener("click", () => {
			window.electron.getDocument((filepath) => {
				if (filepath === null) return;

				window.electron.saveDocument(filepath, (metadata) => {
					if (metadata === null) {
						console.err(`file ${file} could not be saved`);
						return;
					}

					window.electron.createAndSelectTab(metadata)
				})
			})
		})

		options.contentEl.append(t)
		window.electron.IamReady()
	}

	window.electron.onMetadata((event, metadata) => {
		console.log(metadata)
		if (event === "main-document-opened") {
			const parent = document.getElementById("content-recent-opened")	
			const recent = document.getElementById("recent-" + metadata.hash)

			console.log(recent)

			if (recent !== null) 
				parent.prepend(recent);
			else
				parent.prepend(createPreview(metadata))
		} 

		if (event === "main-load-recently-opened") {
			const parent = document.getElementById("content-recent-opened")	

			for (const m of metadata) {
				console.log(parent, 'hello')
				parent.append(createPreview(m))
			}
		}
	})


	addMenu({ name: "🕘", show: true, ...options }, createContent)

	
}

function createDocumentSearch(options) {
	const createRow = (metadata) => {
		return createTemplate(`
			<tr id="${"pdf-" + metadata.hash}">
				<td class="content-search-td">
					<span class="content-search-icon">📄</span>
					<span class="content-search-title">${metadata.title}</span>
				</td>
				<td>${metadata.pages || "—"}</td>
				<td data-opened-at="${metadata.opened_at}">${formatDate(metadata.opened_at) || "—"}</td>
			</tr>
		`)
	}

	const createContent = (options) => {
		const t = createTemplate(`
			<div id="content-search-container">
				<div class="content-search-header">
					<h2>PDF search</h2>
					<input 
						type="input" 
						id="content-search-input" 
						class="content-search-input"
						placeholder="🔍 Search PDFs..."
					/>
					</div>
				</div>
				<div class="total-documents">
					<span id="total-documents">0</span> 
					documents
				</div>

				<div class="content-table-scroll">
					<table class="content-table">
						<colgroup>
							<col style="width: 65%">
							<col style="width: 20%">
							<col style="width: 15%">
						</colgroup>

						<thead>
							<tr>
								<th scope="col">Document</th>
								<th scope="col">Pages</th>
								<th scope="col">Last opened</th>
							</tr>
						</thead>
						<tbody id="pdf-search-tbody">
						</tbody>
					</table>
				</div>
			</div>
		`)


		t.getElementById("content-search-input").addEventListener("input", (e) => {
			const tbody = document.getElementById("pdf-search-tbody")
			const rows = tbody.querySelectorAll("tr")

			console.log(e.target.value==="")

			if (e.target.value === "") {
				for (const row of rows) {
					row.classList.remove("box-hidden")
					row.classList.add("row-shown")
				}
				return;
			}

			for (const row of rows) {
				row.classList.remove("row-shown")
				row.classList.add("box-hidden")
			}

			for (const row of rows) {
				const title = row.querySelector("span.content-search-title")

				if (~title.textContent.split(" ")
						.map(word => word.toLowerCase().startsWith(e.target.value.toLowerCase()))
						.indexOf(true)
				) {
					row.classList.remove("box-shown")
					row.classList.add("row-shown")
				} 
			}
		})

		options.contentEl.append(t)
	}

	window.electron.getAllMetadata((metadatas) => {
		const tbody = document.getElementById("pdf-search-tbody");
		const totalDocuments = document.getElementById("total-documents")

		totalDocuments.textContent = metadatas.length

		for (const metadata of metadatas) {
			tbody.append(createRow(metadata))
		}
	})

	window.electron.onMetadata((event, metadata) => {
		if (event === "main-document-opened") {
			const openedAt = document.querySelector(`#pdf-${metadata.hash} > :nth-child(3)`)

			openedAt.dataset.openedAt = metadata.openedAt
			openedAt.textContent = formatDate(metadata.opened_at)
		}
	})


	addMenu({ name: "🔎", ...options }, createContent)

}
