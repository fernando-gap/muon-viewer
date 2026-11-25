import { createTemplate, addMenu, formatDate } from '../utils.js'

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
				row.classList.remove("box-hidden")
				row.classList.add("row-shown")
			} 
		}
	})

	options.contentEl.append(t)
}

export function createDocumentSearch(options) {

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
