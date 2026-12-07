import { createTemplate, addMenu, formatDate } from '../utils.js'
import { createTagSubmenu, createTagChip } from './tag-submenu.js'

let currentSelectedRow = null;

const createRow = (metadata, dates, tags, submenu) => {
	const t = createTemplate(`
		<tr data-document-id=${metadata.hash}>
			<td class="content-search-td">
				<span class="content-search-icon">📄</span>
				<span class="content-search-title">${metadata.title}</span>
			</td>
			<td data-tag-cell><div class="document-tag-chips"></div></td>
			<td data-pages="${metadata.pages}">${metadata.pages || "—"}</td>
			<td data-opened-at="${metadata.opened_at}">${formatDate(metadata.opened_at, dates) || "—"}</td>
		</tr>
	`)

	t.firstElementChild.addEventListener("contextmenu", (e) => {
		e.preventDefault()

		submenu?.close()
		currentSelectedRow = e.target.closest("tr");

		const menu = document.getElementById("pdf-context-menu")

		menu.style.left = `${e.clientX}px`;
		menu.style.top = `${e.clientY}px`;

		menu.showPopover()
		const rect = menu.getBoundingClientRect()
		menu.style.left = `${Math.max(8, Math.min(e.clientX, document.documentElement.clientWidth - rect.width - 8))}px`
		menu.style.top = `${Math.max(8, Math.min(e.clientY, document.documentElement.clientHeight - rect.height - 8))}px`
	})

	t.querySelector("span.content-search-title").addEventListener("keydown", (e) => {
		if (e.key === "Enter") {
			e.target.blur();
		}
	})

	t.querySelector("span.content-search-title").addEventListener("blur", (e) => {
		e.target.contentEditable = false;
		window.electron.editTitle(currentSelectedRow.dataset.documentId, e.target.textContent)
	})


	if (tags) fillDocumentTags(t.querySelector(".document-tag-chips"), metadata.hash, tags.state)
	return t
}

const createContent = (options) => {
	const strings = options.strings
	const t = createTemplate(`
		<div id="content-search-container">
			<div class="content-search-header">
				<h2>${strings.title}</h2>
				<input 
					type="input" 
					id="content-search-input" 
					class="content-search-input"
					placeholder="${strings.search}"
					aria-label="${strings.title}"
					spellcheck="off"
				/>
				</div>
			</div>
			<div class="total-documents">
				<span id="total-documents">0</span> 
				${strings.count}
			</div>

			<div class="content-table-scroll">
				<table class="content-table">
					<colgroup>
						<col style="width: 40%">
						<col style="width: 25%">
						<col style="width: 20%">
						<col style="width: 15%">
					</colgroup>

					<thead>
						<tr>
							<th scope="col" id="pdf-header-document">${strings.document}</th>
							<th scope="col" id="pdf-header-tags">${options.tagStrings?.title || ""}</th>
							<th scope="col" id="pdf-header-pages">${strings.pages}</th>
							<th scope="col" id="pdf-header-last-opened">${strings.lastOpened}</th>
						</tr>
					</thead>
					<tbody id="pdf-search-tbody">
					</tbody>
				</table>
			</div>
		</div>
		<div id="pdf-context-menu" class="table-context-menu" popover="auto">
			<button class="table-context-menu-button" id="document-open-button">
				<div>👆</div>
				<div>${strings.open}</div>
			</button>
			<button class="table-context-menu-button" id="document-edit-title">
				<div>✏️</div>
				<div>${strings.editTitle}</div></button>
			<button class="table-context-menu-button" id="document-add-tag">
				<span aria-hidden="true">🏷️</span><span>${options.tagStrings?.add || ""}</span>
				<svg class="tag-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>
			</button>
			<div class="table-context-menu-line"></div>
			<button class="table-context-menu-delete" id="document-delete-pdf">
				<div>🗑️</div>
				<div>${strings.delete}</div>
			</button>
		</div>
	`)

	t.getElementById("document-open-button").addEventListener("click", () => {
		window.electron.createAndSelectTab(null, currentSelectedRow.dataset.documentId)
		document.getElementById("pdf-context-menu").hidePopover();
	})

	t.getElementById("document-edit-title").addEventListener("click", () => {
		const title = currentSelectedRow.querySelector("span.content-search-title")
		title.contentEditable = "plaintext-only";
		title.spellcheck = false;
		title.focus();

		document.getElementById("pdf-context-menu").hidePopover();

	})

	t.getElementById("document-delete-pdf").addEventListener("click", (e) => {
		document.getElementById("pdf-context-menu").hidePopover();

		window.electron.deleteDocument(currentSelectedRow.dataset.documentId, (deleted) => {
			if (deleted) {
				currentSelectedRow.remove()
			}
		})

	})

	let swap = {
		lastOpened: false,
		pages: false,
		title: false
	};

	t.getElementById("pdf-header-last-opened").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#pdf-search-tbody [data-opened-at]"))

		rows.sort((a, b) => {
			if (swap.lastOpened) return new Date(a.dataset.openedAt)  - new Date(b.dataset.openedAt)
			return new Date(b.dataset.openedAt)  - new Date(a.dataset.openedAt)
		})

		swap.lastOpened = !swap.lastOpened;

		for (const row of rows) {
			document.getElementById("pdf-search-tbody").prepend(row.parentElement)
		}

	})

	t.getElementById("pdf-header-document").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#pdf-search-tbody .content-search-title"))

		if (swap.title)
			rows.sort((a, b) => a.textContent.localeCompare(b.textContent))
		else
			rows.sort((a, b) => b.textContent.localeCompare(a.textContent))

		swap.title = !swap.title;

		for (const row of rows) {
			document.getElementById("pdf-search-tbody").prepend(row.parentElement.parentElement)
		}

	})

	t.getElementById("pdf-header-pages").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#pdf-search-tbody [data-pages]"))

		rows.sort((a, b) => {
			if (!swap.pages) return a.dataset.pages - b.dataset.pages 
			return b.dataset.pages - a.dataset.pages
		})

		swap.pages = !swap.pages;

		for (const row of rows) {
			document.getElementById("pdf-search-tbody").prepend(row.parentElement)
		}

	})

	t.getElementById("content-search-input").addEventListener("input", (e) => {
		const tbody = document.getElementById("pdf-search-tbody")
		const rows = tbody.querySelectorAll("tr")

		if (e.target.value === "") {
			for (const row of rows) {
				const title = row.querySelector("span.content-search-title")
				title.textContent = title.textContent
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

			const textContent = title.textContent.trim().toLowerCase()
			const inputValue = e.target.value.trim().toLowerCase()

			const match = textContent.toLowerCase().indexOf(inputValue)

			if (match === -1) continue

			const matchEnd = match + inputValue.length

			const bounds = {
				textStart: title.textContent.substring(0, match),
				match: title.textContent.substring(match, matchEnd),
				textEnd: title.textContent.slice(matchEnd)
			}

			const newInnerHtml = `${bounds.textStart}<mark>${bounds.match}</mark>${bounds.textEnd}`

			if (~match) {
				title.innerHTML = newInnerHtml
				row.classList.remove("box-hidden")
				row.classList.add("row-shown")
			} 
		}
	})

	options.contentEl.append(t)
}

export function fillDocumentTags(cell, hash, state) {
	const assigned = new Set(state.assignments.filter(item => item.hash === hash).map(item => item.tag_id))
	cell.replaceChildren(...state.tags.filter(tag => assigned.has(tag.id)).map(createTagChip))
}

export function createDocumentSearch(options) {
	addMenu({ name: "🔎", label: options.strings.title, ...options }, createContent)
	let submenu
	if (options.tags) {
		const menu = document.getElementById('pdf-context-menu')
		const parent = document.getElementById('document-add-tag')
		submenu = createTagSubmenu(menu, parent, options.tags, options.tagStrings)
		parent.addEventListener('click', () => submenu.open(currentSelectedRow.dataset.documentId))
	}


	window.electron.getAllMetadata((metadatas) => {
		const tbody = document.getElementById("pdf-search-tbody");
		const totalDocuments = document.getElementById("total-documents")

		totalDocuments.textContent = metadatas.length

		for (const metadata of metadatas) {
			tbody.append(createRow(metadata, options.dates, options.tags, submenu))
		}
	})

	window.electron.onMetadata((event, metadata) => {
		if (event === "main-document-opened") {
			const openedAt = document.querySelector(`#pdf-search-tbody [data-document-id="${metadata.hash}"] > [data-opened-at]`)
			if (openedAt !== null) {
				openedAt.dataset.openedAt = metadata.opened_at
				openedAt.textContent = formatDate(metadata.opened_at, options.dates)
			} else {
				const tbody = document.getElementById("pdf-search-tbody");
				const totalDocuments = document.getElementById("total-documents")

				totalDocuments.textContent = Number(totalDocuments.textContent.trim()) + 1
				tbody.prepend(createRow(metadata, options.dates, options.tags, submenu))
			}
		}
	})


	return {
		refreshTags() {
			for (const row of document.querySelectorAll('#pdf-search-tbody [data-document-id]')) {
				fillDocumentTags(row.querySelector('.document-tag-chips'), row.dataset.documentId, options.tags.state)
			}
			submenu.refresh()
		}
	}
}
