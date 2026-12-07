import { createTemplate, addMenu } from '../utils.js'

export function createLanguagePreferences(options) {
	addMenu({ name: options.strings.menu, ...options }, renderLanguage)
}

function renderLanguage(options) {
	const { strings, language, languages, settings } = options
	const content = createTemplate(`
		<h1>${strings.title}</h1>
		<label for="language-select" class="providers-label">${strings.label}</label>
		<select id="language-select" aria-describedby="language-status"></select>
		<p id="language-status" role="status" aria-live="polite"></p>
	`)
	const select = content.getElementById('language-select')
	const status = content.getElementById('language-status')
	let savedLanguage = languages.some(item => item.id === settings.language) ? settings.language : language

	for (const { id, name } of languages) {
		const option = document.createElement('option')
		option.value = id
		option.textContent = name
		select.append(option)
	}

	select.value = savedLanguage
	status.textContent = savedLanguage === language ? '' : strings.restart
	select.addEventListener('change', async () => {
		if (select.disabled) return
		select.disabled = true
		status.textContent = ''

		try {
			savedLanguage = await window.electron.saveLanguage(select.value)
			settings.language = savedLanguage
			select.value = savedLanguage
			status.textContent = savedLanguage === language ? '' : strings.restart
		} catch (error) {
			console.error('Could not save language:', error)
			select.value = savedLanguage
			status.textContent = strings.error
		} finally {
			select.disabled = false
		}
	})

	options.contentEl.classList.add('language-preferences')
	options.contentEl.append(content)
}
