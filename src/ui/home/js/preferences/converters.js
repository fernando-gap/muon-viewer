import { createTemplate, addMenu } from '../utils.js'

const fields = [
	{ key: 'pageSize', values: ['A4', 'Letter', 'Legal', 'A3'] },
	{ key: 'orientation', values: ['portrait', 'landscape'] },
	{ key: 'margins', values: ['default', 'none'] },
	{ key: 'pageStyle', values: ['print', 'screen'] }
]

export function createConverterPreferences(options) {
	addMenu({ name: options.strings.menu, sidebarId: 'preferences-converters', ...options }, renderConverters)
}

function renderConverters(options) {
	const { strings, settings } = options
	const url = settings.converters.url

	const content = createTemplate(`
		<h1>${strings.title}</h1>
		<h2 class="converters-heading">${strings.url.title}</h2>
		<p class="converters-description">${strings.url.description}</p>
		<div class="converters-fields">${fields.map(field => fieldHtml(field, strings, url)).join('')}</div>
		<label class="converters-check">
			<input type="checkbox" id="converters-url-printBackground" ${url.printBackground ? 'checked' : ''}>
			${strings.url.printBackground}
		</label>
	`)

	for (const { key } of fields) {
		content.getElementById(`converters-url-${key}`).addEventListener('change', event => saveOption(settings, key, event.target.value))
	}

	content.getElementById('converters-url-printBackground')
		.addEventListener('change', event => saveOption(settings, 'printBackground', event.target.checked))

	options.contentEl.classList.add('converters-preferences')
	options.contentEl.append(content)
}

function fieldHtml({ key, values }, strings, url) {
	const choices = values.map(value => {
		const label = strings.values[value] ?? value
		return `<option value="${value}" ${url[key] === value ? 'selected' : ''}>${label}</option>`
	})

	return `
		<div class="converters-field">
			<label for="converters-url-${key}" class="providers-label">${strings.url[key]}</label>
			<select id="converters-url-${key}" class="converters-select">${choices.join('')}</select>
		</div>`
}

function saveOption(settings, key, value) {
	settings.converters.url[key] = value
	window.electron.saveSettings('converters', settings.converters)
}
