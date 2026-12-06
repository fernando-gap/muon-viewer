import { createTemplate, addMenu } from '../utils.js'

export function createAnnotationPreferences(options) {
	addMenu({ name: '🗄️ Annotations', ...options }, renderAnnotationStorage)
}

function renderAnnotationStorage(options) {
	const content = createTemplate(`
		<h1>Annotation Storage</h1>
		<p>Delete Muon's stored annotations across all documents. This cannot be undone.
			PDF files, including their embedded annotations, are not modified.</p>
		<button type="button" id="annotation-delete-all">Delete all annotations</button>
		<p id="annotation-storage-status" role="status" aria-live="polite"></p>
	`)
	const button = content.getElementById('annotation-delete-all')
	const status = content.getElementById('annotation-storage-status')

	button.addEventListener('click', async () => {
		if (button.disabled) return
		button.disabled = true
		try {
			const result = await window.electron.deleteAllAnnotations()
			if (result.status === 'deleted') status.textContent = 'All stored annotations deleted.'
		} catch (error) {
			console.error('Unable to delete stored annotations:', error)
			status.textContent = 'Could not delete annotations. Please try again. If this continues, check the application logs.'
		} finally {
			button.disabled = false
		}
	})

	options.contentEl.classList.add('annotation-preferences')
	options.contentEl.append(content)
}
