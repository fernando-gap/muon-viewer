import { createTemplate, addMenu } from '../utils.js'
import { openUrlHtml, wireOpenUrl } from './open-url.js'

let currentSelectedRow = null;

const createPreview = (metadata) => {
	const t = createTemplate(`
		<div class="content-recent-size" id="recent-${metadata.hash}" data-document-id="${metadata.hash}">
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

	t.firstElementChild.addEventListener("contextmenu", (e) => {
		e.preventDefault()

		currentSelectedRow = e.target.closest("div.content-recent-size");

		console.log(currentSelectedRow)

		const menu = document.getElementById("recent-context-menu")

		menu.style.left = `${e.clientX}px`;
		menu.style.top = `${e.clientY}px`;

		menu.showPopover()
	})


	return t
}

const createContent = (options) => {
	const strings = options.strings
	const t = createTemplate(`
		<div style="display: flex; align-items: flex-end; gap: 12px">
			<h2 style="margin: 0; padding: 0; font-weight: normal;">${strings.title}</h2>
			<button id="open-document">
				<span>📁</span>
				<span class="open-document">${strings.openDocument}</span>
			</button>
			<button id="open-url">
				<span>🔗</span>
				<span class="open-document">${strings.openUrl}</span>
			</button>
		</div>

		${openUrlHtml(strings)}

		<div class="content-recent-opened" id="content-recent-opened"></div>

		<div id="recent-context-menu" class="table-context-menu" popover="auto">
			<button class="table-context-menu-button" id="recent-delete-button">
				<div>🗑️</div>
				<div>${strings.remove}</div>
			</button>
		</div>
	`)

	t.getElementById("recent-delete-button").addEventListener("click", () => {
		document.getElementById("recent-context-menu").hidePopover();
		currentSelectedRow.remove()
		window.electron.resetOpenedAt(currentSelectedRow.dataset.documentId)
	})

	wireOpenUrl(t, strings)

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


export function createRecentlyOpen(options) {

	window.electron.onMetadata((event, metadata) => {
		if (event === "main-document-opened") {
			const parent = document.getElementById("content-recent-opened")	
			const recent = document.getElementById("recent-" + metadata.hash)

			if (recent !== null) 
				parent.prepend(recent);
			else
				parent.prepend(createPreview(metadata))
		} 

		if (event === "main-load-recently-opened") {
			const parent = document.getElementById("content-recent-opened")	

			for (const m of metadata) {
				parent.append(createPreview(m))
			}
		}
	})


	addMenu({ name: "🕘", label: options.strings.title, show: true, ...options }, createContent)
}
