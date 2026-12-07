import { createTemplate, addMenu } from '../utils.js'

export function createThemePreferences(options) {
	addMenu({ name: options.strings.menu, ...options }, renderTheme)
}

function renderTheme(options) {
	const theme = options.settings.theme
	const strings = options.strings
	const content = createTemplate(`
		<h1>${strings.title}</h1>
		<section class="theme-section" aria-labelledby="theme-highlight-heading">
			<h2 id="theme-highlight-heading">${strings.highlights}</h2>
			<div class="theme-highlights" id="theme-highlight-colors"></div>
		</section>
		<section aria-label="${strings.pageColors}">
			<div class="theme-page-colors" id="theme-page-colors"></div>
		</section>
		<footer class="theme-actions">
			<button type="button" id="theme-dark-mode" class="theme-switch" role="switch">
				<span class="theme-switch-track" aria-hidden="true"></span><span>${strings.darkMode}</span>
			</button>
			<button type="button" id="theme-reset-colors" class="theme-button theme-reset">${strings.reset}</button>
			<span id="theme-status" class="theme-status" role="status"></span>
		</footer>
	`)

	content.getElementById('theme-highlight-colors').append(createHighlightColors(theme, strings))
	content.getElementById('theme-page-colors').append(createPageColors(theme, strings))

	const mode = content.getElementById('theme-dark-mode')
	mode.setAttribute('aria-checked', String(theme.page.darkMode))

	mode.addEventListener('click', () => {
		theme.page.darkMode = !theme.page.darkMode
		mode.setAttribute('aria-checked', String(theme.page.darkMode))

		window.electron.saveSettings('theme', theme)
	})

	content.getElementById('theme-reset-colors').addEventListener('click', () => resetColors(options))
	options.contentEl.classList.add('theme-preferences')
	options.contentEl.replaceChildren(content)
}

function createHighlightColors(theme, strings) {
	const content = document.createDocumentFragment()
	const colors = ['yellow', 'green', 'blue', 'pink', 'red']

	for (const [index, key] of colors.entries()) {
		const id = `theme-color-${index + 1}`
		const label = strings.colors[key]

		content.append(createColorInput(id, label, theme.highlight[key], value => {
			theme.highlight[key] = value
			theme.highlight[`${key}_HCM`] = value
			window.electron.saveSettings('theme', theme)
		}, strings))
	}

	return content
}

function createPageColors(theme, strings) {
	const content = document.createDocumentFragment()
	const colors = [
		['theme-bg', strings.background, 'darkBackground'],
		['theme-fg', strings.text, 'darkForeground']
	]

	for (const [id, label, key] of colors) {
		const field = createColorInput(id, label, theme.page[key], value => {
			theme.page[key] = value
			window.electron.saveSettings('theme', theme)
		}, strings)
		const caption = createTemplate(`<label for="${id}-hex">${label}</label>`)

		field.querySelector('.theme-color-copy').prepend(caption)
		content.append(field)
	}

	return content
}

function createColorInput(id, label, value, onChange, strings) {
	const content = createTemplate(`
		<div class="theme-color" id="${id}">
			<input type="color" id="${id}-picker" class="theme-picker" aria-label="${strings.colorLabel.replace('{label}', label)}">
			<div class="theme-color-copy">
				<input type="text" id="${id}-hex" class="theme-hex" aria-label="${strings.hexLabel.replace('{label}', label)}"
					pattern="#[0-9a-fA-F]{6}" maxlength="7" spellcheck="false" autocomplete="off" required>
			</div>
		</div>
	`)

	const hex = content.querySelector('input[type="text"]')
	const picker = content.querySelector('input[type="color"]')
	hex.value = value
	picker.value = value

	const commitHex = () => {
		if (!hex.validity.valid) {
			hex.value = picker.value
			return
		}
		if (hex.value.toLowerCase() === picker.value) return

		picker.value = hex.value
		onChange(hex.value)
	}

	picker.addEventListener('input', () => { hex.value = picker.value })
	picker.addEventListener('change', () => onChange(picker.value))
	hex.addEventListener('change', commitHex)
	hex.addEventListener('keydown', event => {
		if (event.key !== 'Enter' && event.key !== 'Escape') return

		event.preventDefault()
		if (event.key === 'Escape') hex.value = picker.value
		if (event.key === 'Enter') commitHex()
		hex.blur()
	})

	return content
}

async function resetColors(options) {
	let theme
	const content = options.contentEl
	const status = content.querySelector('#theme-status')

	content.inert = true
	status.textContent = ''

	try {
		theme = await window.electron.resetThemeColors()
	} catch (error) {
		console.error('Could not reset theme colors.', error)
		status.textContent = options.strings.error
		return
	} finally {
		content.inert = false
	}

	options.settings.theme = theme
	renderTheme(options)
	content.querySelector('#theme-reset-colors').focus()
}
