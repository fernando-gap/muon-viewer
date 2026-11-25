import { createTemplate, addMenu } from '../utils.js'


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


export function createRecentlyOpen(options) {

	window.electron.onMetadata((event, metadata) => {
		console.log(metadata)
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


	addMenu({ name: "🕘", show: true, ...options }, createContent)	
}
