import { createTemplate, addMenu, formatDate } from '../utils.js'

let currentSelectedRow = null;

const onDropdownClick = (e) => {
	const buttons = document.querySelectorAll("#dropdown-content button")
	const buttonLabel = document.getElementById("document-selected-label")
	const searchInput = document.getElementById("content-highlight-input")

	for (const button of buttons) {
		button.children[0].classList.add("visibility-hidden")
	}

	const buttonClosest = e.target.closest("button")

	buttonClosest.children[0].classList.remove("visibility-hidden")

	buttonLabel.textContent = buttonClosest.children[1].textContent
	buttonLabel.dataset.documentId = buttonClosest.dataset.documentId

	const tbody = document.getElementById("highlight-search-tbody")
	const rows = tbody.querySelectorAll("tr")

	if (buttonClosest.id === "all-documents") {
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
		if (row.dataset.documentId === buttonLabel.dataset.documentId) {

			if (searchInput.value !== "") {
				const columns = row.querySelectorAll("p")

				for (let i = 0; i < columns.length-2; i++) {
					const hasMatch = columns[i].textContent.trim().split(" ").map(word => {
						return searchInput.value.toLowerCase().startsWith(word.toLowerCase())
							|| word.toLowerCase().startsWith(searchInput.value)
					})

					if (~hasMatch.indexOf(true)) {
						row.classList.remove("box-hidden")
						row.classList.add("row-shown")
						break
					} 
				}
			} else {
				row.classList.remove("box-hidden")
				row.classList.add("row-shown")
			}
		} 
	}
}

const createDropdownRow = (metadata) => {
	const t = createTemplate(`
		<button class="dropdown-list" data-document-id="${metadata.hash}">
			<span class="visibility-hidden">✔️</span>
			<span class="dropdown-text">${metadata.title}</span>
		</button>
	`)

	t.firstElementChild.addEventListener(("click"), onDropdownClick)
	return t
}

const createAnnotationRow = (metadata, strings, dates) => {


	const comment = metadata.annotation.popup ? metadata.annotation.popup.contents : "—";

	const t = createTemplate(`
		<tr data-document-id="${metadata.hash}" data-annotation-id="${metadata.id}">
			<td>
				<p class="content-highlight-column highlight-wrap" data-annotation>
					${metadata.annotation.text}
				</p>
				<button class="showmoreless">${strings.showMore}</button>
			</td>
			<td>
				<p class="content-highlight-column" data-comment>${comment}</p>
				<button class="showmoreless">${strings.showMore}</button>
			</td>
			<td>
				<p class="content-highlight-column" data-title>${metadata.title}</p>
				<div class="content-highlight-date" data-updated-at="${metadata.updated_at}">
					${strings.page.replace('{page}', metadata.annotation.pageIndex + 1)} · ${formatDate(metadata.updated_at, dates)}
				</div>
			</td>
		</tr>
	`)

	for (const btn of t.querySelectorAll('button')) {
		btn.addEventListener("click", (e) => {
			const collapsed = e.target
				.previousElementSibling
				.classList.toggle("content-highlight-column")

			e.target.textContent = collapsed ? strings.showMore : strings.showLess;
		})
	}

	t.firstElementChild.addEventListener("contextmenu", (e) => {
		e.preventDefault()

		currentSelectedRow = e.target.closest("tr")

		const menu = document.getElementById("highlight-context-menu")

		menu.style.left = `${e.clientX}px`;
		menu.style.top = `${e.clientY}px`;

		menu.showPopover()
	})

	t.querySelector("p[data-comment]").addEventListener("keydown", (e) => {
		if (e.key === "Enter") {
			e.target.blur();
		}
	})

	t.querySelector("p[data-comment]").addEventListener("blur", (e) => {
		e.target.contentEditable = false;
		window.electron.editAnnotationComment(currentSelectedRow.dataset.annotationId, e.target.textContent)
	})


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
					id="content-highlight-input"
					class="content-search-input" 
					placeholder="${strings.search}"
					aria-label="${strings.title}"
					spellcheck="off"
				/>
				
				<div style="flex-grow: 1">
					<div style="display: flex;">
						<button 
							popovertarget="highlight-search-dropdown" 
							class="highlight-button-dropdown"
						>
							<span id="document-selected-label" class="dropdown-text">${strings.allDocuments}</span>
							<span class="chevron">⌄</span>
						</button>
						<div id="highlight-search-dropdown" popover="auto">
							<div class="dropdown-content dropdown-scroll" id="dropdown-content">
								<input type="search" placeholder="${strings.findDocument}" aria-label="${strings.findDocument}" id="find-document" spellcheck="off">
								<button id="all-documents">
									<span>✔️</span>
									<span>${strings.allDocuments}</span>
								</button>
								<div class="dropdown-scroll" id="highlight-dropdown-id">
								</div>
							</div>
						</div>
					</div>
				</div>

				<select class="content-highlight-filter-date" id="dropdown-date-highlight">
					<option value="Newest first">${strings.newest}</option>
					<option value="Oldest first">${strings.oldest}</option>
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
							<th scope="col" id="highlight-header-annotation">${strings.highlight}</th>
							<th scope="col" id="highlight-header-comment">${strings.comment}</th>
							<th scope="col" id="highlight-header-source">${strings.source}</th>
						</tr>
					</thead>
					<tbody id="highlight-search-tbody"></tbody>
				</table>
			</div>
		</div>
		<div id="highlight-context-menu" class="table-context-menu" popover="auto">
			<button class="table-context-menu-button" id="annotation-open-button">
				<div>👆</div>
				<div>${strings.showInPdf}</div>
			</button>
			<button class="table-context-menu-button" id="annotation-edit-comment">
				<div>✏️</div>
				<div>${strings.editComment}</div></button>
			<div class="table-context-menu-line"></div>
			<button class="table-context-menu-delete" id="annotation-delete">
				<div>🗑️</div>
				<div>${strings.delete}</div>
			</button>
		</div>
	`)


	t.getElementById("annotation-open-button").addEventListener("click", () => {
		window.electron.openAtAnnotation(currentSelectedRow.dataset.annotationId)
		document.getElementById("highlight-context-menu").hidePopover();
	})

	t.getElementById("annotation-edit-comment").addEventListener("click", () => {
		const comment = currentSelectedRow.querySelector("p[data-comment]")
		comment.contentEditable = "plaintext-only";
		comment.spellcheck = false;
		comment.focus();

		document.getElementById("highlight-context-menu").hidePopover();
	})

	t.getElementById("annotation-delete").addEventListener("click", (e) => {
		document.getElementById("highlight-context-menu").hidePopover();

		window.electron.deleteAnnotation(currentSelectedRow.dataset.annotationId, (deleted) => {
			if (deleted) {
				currentSelectedRow.remove()
			}
		})

	})


	let swap = {
		annotation: false,
		comment: false,
		source: false,
	}

	t.getElementById("dropdown-date-highlight").addEventListener("change", (e) => {
		const rows = Array.from(document.querySelectorAll("#highlight-search-tbody [data-updated-at]"))

		rows.sort((a, b) => {
			if (e.target.value === "Oldest first") return new Date(a.dataset.openedAt)  - new Date(b.dataset.openedAt)
			return new Date(b.dataset.openedAt)  - new Date(a.dataset.openedAt)
		})

		for (const row of rows) {
			document.getElementById("highlight-search-tbody").prepend(row.parentElement.parentElement)
		}
	})

	t.getElementById("highlight-header-comment").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#highlight-search-tbody [data-comment]"))

		if (swap.comment)
			rows.sort((a, b) => a.textContent.trim().localeCompare(b.textContent.trim()))
		else
			rows.sort((a, b) => b.textContent.trim().localeCompare(a.textContent.trim()))

		swap.comment = !swap.comment;

		for (const row of rows) {
			document.getElementById("highlight-search-tbody").prepend(row.parentElement.parentElement)
		}

	})

	t.getElementById("highlight-header-source").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#highlight-search-tbody [data-title]"))

		if (swap.source)
			rows.sort((a, b) => a.textContent.trim().localeCompare(b.textContent.trim()))
		else
			rows.sort((a, b) => b.textContent.trim().localeCompare(a.textContent.trim()))

		swap.source = !swap.source;

		for (const row of rows) {
			document.getElementById("highlight-search-tbody").prepend(row.parentElement.parentElement)
		}

	})

	t.getElementById("highlight-header-annotation").addEventListener("click", () => {
		const rows = Array.from(document.querySelectorAll("#highlight-search-tbody [data-annotation]"))

		if (swap.annotation)
			rows.sort((a, b) => a.textContent.trim().localeCompare(b.textContent.trim()))
		else
			rows.sort((a, b) => b.textContent.trim().localeCompare(a.textContent.trim()))

		swap.annotation = !swap.annotation;

		for (const row of rows) {
			document.getElementById("highlight-search-tbody").prepend(row.parentElement.parentElement)
		}

	})


	t.getElementById("all-documents").addEventListener("click", onDropdownClick)

	t.getElementById("find-document").addEventListener("input", (e) => {
		const dropdown = document.getElementById("highlight-dropdown-id")
		const buttons = dropdown.querySelectorAll("button")

		if (e.target.value === "") {
			for (const button of buttons) {
				button.children[1].textContent = button.children[1].textContent
				button.classList.remove("box-hidden")
			}
			return;
		}

		for (const button of buttons) {
			button.classList.add("box-hidden")
		}

		for (const button of buttons) {

			const original = button.children[1].textContent.trim()
			const textContent = button.children[1].textContent.trim().toLowerCase()
			const inputValue = e.target.value.trim().toLowerCase()

			const match = textContent.toLowerCase().indexOf(inputValue)

			if (match === -1) continue

			const matchEnd = match + inputValue.length

			const bounds = {
				textStart: original.substring(0, match),
				match: original.substring(match, matchEnd),
				textEnd: original.slice(matchEnd)
			}

			const newInnerHtml = `${bounds.textStart}<mark>${bounds.match}</mark>${bounds.textEnd}`

			if (~match) {
				button.children[1].innerHTML = newInnerHtml
				button.classList.remove("box-hidden")
			} 
		}
	})

	t.getElementById("content-highlight-input").addEventListener("input", (e) => {
		const tbody = document.getElementById("highlight-search-tbody")
		const rows = tbody.querySelectorAll("tr")

		if (e.target.value === "") {
			for (const row of rows) {
				for (const col of row.querySelectorAll("p")) {
					col.textContent = col.textContent
				}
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
			const columns = row.querySelectorAll("p")

			for (const text of columns) {
				text.textContent = text.textContent

				const original = text.textContent.trim()
				const textContent = text.textContent.trim().toLowerCase()
				const inputValue = e.target.value.trim().toLowerCase()

				const match = textContent.toLowerCase().indexOf(inputValue)

				if (match === -1) continue

				const matchEnd = match + inputValue.length

				const bounds = {
					textStart: original.substring(0, match),
					match: original.substring(match, matchEnd),
					textEnd: original.slice(matchEnd)
				}

				const newInnerHtml = `${bounds.textStart}<mark>${bounds.match}</mark>${bounds.textEnd}`

				if (~match) {
					text.innerHTML = newInnerHtml
					row.classList.remove("box-hidden")
					row.classList.add("row-shown")
					break
				} 
			}
		}
	})

	options.contentEl.append(t)

	window.electron.getAllAnnotations((metadatas) => {

		const dropdownParent = document.getElementById("highlight-dropdown-id")
		const tableParent = document.getElementById("highlight-search-tbody")

		const documentMap = new Map();

		for (const metadata of metadatas) {

			const annotationRow = createAnnotationRow(metadata, strings, options.dates)
			tableParent.append(annotationRow)

			if (documentMap.get(metadata.hash)) continue
			documentMap.set(metadata.hash, true)

			const dropdownRow = createDropdownRow(metadata)
			dropdownParent.append(dropdownRow)
		}

	})

	window.electron.onMetadata((event, metadata) => {
		if (event === "main-delete-all-annotations") {
			document.getElementById("highlight-search-tbody").replaceChildren()
			document.getElementById("highlight-dropdown-id").replaceChildren()
			document.getElementById("all-documents").click()
			return
		}
		if (event === "main-new-annotation") {
			const dropdownParent = document.getElementById("highlight-dropdown-id")
			const tableParent = document.getElementById("highlight-search-tbody")

			const annotationRow = createAnnotationRow(metadata, strings, options.dates)
			tableParent.prepend(annotationRow)

			if(dropdownParent.querySelector(`button[data-document-id="${metadata.hash}"]`) !== null) return;

			const dropdownRow = createDropdownRow(metadata)
			dropdownParent.append(dropdownRow)

		} else if (event === "main-update-annotation") {
			const tableParent = document.getElementById("highlight-search-tbody")

			const annotation = tableParent.querySelector(`[data-annotation-id="${metadata.id}"]`)
			if (annotation === null) return;

			const c = annotation.querySelector("[data-comment]")
			c.textContent = metadata.annotation.popup.contents || "—"
		} else if (event === "main-delete-comment") {
			const tableParent = document.getElementById("highlight-search-tbody")

			const annotation = tableParent.querySelector(`[data-annotation-id="${metadata.id}"]`)
			if (annotation === null) return;

			const c = annotation.querySelector("[data-comment]")
			c.textContent = "—"

		}

		updateShowMoreLess(options)
	})
}

const updateShowMoreLess = (options) => {
	const showButton = options.contentEl.querySelectorAll(".showmoreless")
	for (const button of showButton) {
		const text = button.previousElementSibling
		button.hidden = text.scrollHeight <= text.clientHeight;
	}
}

export function createHighlightSearch(options) {
	addMenu({ name: "🖍️", label: options.strings.title, ...options }, createContent, (options) => {
		const showButton = options.contentEl.querySelectorAll(".showmoreless")
		for (const button of showButton) {
			const text = button.previousElementSibling
			button.hidden = text.scrollHeight <= text.clientHeight;
		}
	})
}
