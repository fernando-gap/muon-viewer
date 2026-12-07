import { createTemplate, addMenu } from '../utils.js'

export function createAnnotationPreferences(options) {
	addMenu({ name: options.strings.menu, ...options }, renderAnnotationStorage)
}

function renderAnnotationStorage(options) {
	const strings = options.strings
	const content = createTemplate(`
		<h1>${strings.title}</h1>
		<p>${strings.description}</p>
		<button type="button" id="annotation-delete-all">${strings.deleteAll}</button>
		<p id="annotation-storage-status" role="status" aria-live="polite"></p>
	`)
	const button = content.getElementById('annotation-delete-all')
	const status = content.getElementById('annotation-storage-status')

	button.addEventListener('click', async () => {
		if (button.disabled) return
		button.disabled = true
		try {
			const result = await window.electron.deleteAllAnnotations()
			if (result.status === 'deleted') status.textContent = strings.deleted
		} catch (error) {
			console.error('Unable to delete stored annotations:', error)
			status.textContent = strings.error
		} finally {
			button.disabled = false
		}
	})

	options.contentEl.classList.add('annotation-preferences')
	options.contentEl.append(content)
}
