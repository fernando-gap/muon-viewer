import { addMenu } from '../utils.js'
import { tagElement, tagPalette } from '../tags.js'

export function createTagPreferences(options) {
	let panel
	addMenu({ name: options.strings.menu, sidebarId: 'preferences-tags', ...options }, ({ contentEl }) => {
		panel = renderTagPreferences(contentEl, options.tags, options.strings)
	})
	return panel
}

export function renderTagPreferences(container, actions, strings) {
	container.classList.add('tags-preferences')

	const heading = tagElement('h1', '', strings.title)

	const list = tagElement('div', 'tag-list')
	list.id = 'tags-list'

	const error = tagElement('p', 'tag-error')
	error.id = 'tags-error'
	error.setAttribute('role', 'alert')

	const add = tagElement('button', 'theme-button', strings.add)
	add.id = 'tags-add'

	const form = tagElement('div', 'tag-editor')
	form.id = 'tags-create-form'
	form.hidden = true

	const panel = { actions, strings, color: actions.state.palette[0] }
	const palette = tagPalette(actions.state.palette, panel.color, strings, selected => selectDraftColor(panel, selected))

	const name = tagElement('input', 'tag-name')
	name.id = 'tags-new-name'
	name.placeholder = strings.name
	name.setAttribute('aria-label', strings.name)

	const create = tagElement('button', 'theme-button', strings.create)
	create.id = 'tags-create'

	const cancel = tagElement('button', 'theme-button', strings.cancel)
	cancel.id = 'tags-cancel'

	Object.assign(panel, { list, error, add, form, palette, name, create })
	form.append(palette, name, create, cancel)
	container.append(heading, list, error, add, form)

	add.addEventListener('click', () => openDraft(panel))
	cancel.addEventListener('click', () => cancelDraft(panel))
	create.addEventListener('click', () => createTag(panel))
	name.addEventListener('keydown', event => handleDraftKey(panel, event))

	const refresh = () => refreshTags(panel)
	refresh()

	return { refresh }
}

function selectDraftColor(panel, color) {
	panel.color = color

	for (const button of panel.palette.children) {
		button.setAttribute('aria-pressed', String(button.dataset.color === color))
	}
}

function openDraft(panel) {
	panel.error.textContent = ''
	panel.add.hidden = true
	panel.form.hidden = false
	panel.name.focus()
}

function cancelDraft(panel) {
	if (panel.actions.pending) return

	panel.error.textContent = ''
	closeDraft(panel)
}

function handleDraftKey(panel, event) {
	if (event.key === 'Enter') {
		event.preventDefault()
		createTag(panel)
	}

	if (event.key === 'Escape' && !panel.actions.pending) closeDraft(panel)
}

function handleTagNameKey(panel, view, event) {
	if (event.key !== 'Enter') return

	event.preventDefault()
	commitTagName(panel, view)
}

function refreshTags(panel) {
	const focused = document.activeElement?.dataset
	panel.list.replaceChildren()

	for (const tag of panel.actions.state.tags) {
		const view = renderTagRow(panel, tag)
		panel.list.append(view.row)
		if (focused?.tagName === String(tag.id)) view.input.focus()
	}
}

function closeDraft(panel) {
	panel.form.hidden = true
	panel.add.hidden = false
	panel.name.value = ''
	selectDraftColor(panel, panel.actions.state.palette[0])
	panel.add.focus()
}

async function createTag(panel) {
	if (panel.actions.pending) return

	panel.create.disabled = true
	panel.error.textContent = ''

	const failure = await panel.actions.create(panel.name.value, panel.color)
	panel.create.disabled = false

	if (failure) {
		panel.error.textContent = panel.strings.errors[failure]
		panel.name.focus()
		return
	}

	refreshTags(panel)
	closeDraft(panel)
}

function renderTagRow(panel, tag) {
	const { actions, strings } = panel
	const row = tagElement('div', 'tag-row')
	row.dataset.tagId = String(tag.id)

	const picker = tagElement('button', 'tag-color')
	picker.style.backgroundColor = tag.color
	picker.dataset.tagColor = String(tag.id)
	picker.setAttribute('aria-label', `${strings.color}: ${tag.name}`)

	const view = { tag, row, picker }
	const colors = tagPalette(actions.state.palette, tag.color, strings, selected => updateTagColor(panel, view, selected))
	colors.setAttribute('popover', 'auto')
	picker.addEventListener('click', () => showTagColors(view))

	const input = tagElement('input', 'tag-name')
	input.value = tag.name
	input.dataset.tagName = String(tag.id)
	input.setAttribute('aria-label', strings.name)
	input.setAttribute('aria-describedby', 'tags-error')
	input.addEventListener('blur', () => commitTagName(panel, view))
	input.addEventListener('keydown', event => handleTagNameKey(panel, view, event))

	const remove = tagElement('button', 'tag-delete')
	remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>'
	remove.dataset.tagDelete = String(tag.id)
	remove.setAttribute('aria-label', `${strings.delete}: ${tag.name}`)
	remove.addEventListener('click', () => deleteTag(panel, view))

	Object.assign(view, { colors, input, remove })
	row.append(picker, input, remove, colors)

	return view
}

function showTagColors(view) {
	const { picker, colors } = view
	colors.showPopover()

	const anchor = picker.getBoundingClientRect()
	const size = colors.getBoundingClientRect()
	colors.style.left = `${Math.max(8, Math.min(anchor.left, document.documentElement.clientWidth - size.width - 8))}px`
	colors.style.top = `${Math.max(8, Math.min(anchor.bottom, document.documentElement.clientHeight - size.height - 8))}px`
}

async function updateTagColor(panel, view, selected) {
	const { tag, colors } = view
	if (panel.actions.pending) return

	colors.inert = true

	const failure = await panel.actions.update(tag.id, tag.name, selected)
	colors.inert = false
	panel.error.textContent = failure ? panel.strings.errors[failure] : ''
	colors.hidePopover()
	if (!failure) refreshTags(panel)

	for (const item of panel.list.children) {
		if (item.dataset.tagId === String(tag.id)) item.children[0].focus()
	}
}

async function commitTagName(panel, view) {
	const { tag, input } = view
	if (input.value === tag.name || panel.actions.pending) return

	input.readOnly = true

	const failure = await panel.actions.update(tag.id, input.value, tag.color)
	input.readOnly = false
	panel.error.textContent = failure ? panel.strings.errors[failure] : ''

	if (failure) {
		input.value = tag.name
		return
	}

	refreshTags(panel)
}

async function deleteTag(panel, view) {
	const { tag, remove } = view
	if (panel.actions.pending) return

	remove.disabled = true

	const failure = await panel.actions.delete(tag.id)
	remove.disabled = false
	panel.error.textContent = failure ? panel.strings.errors[failure] : ''

	if (failure) return

	refreshTags(panel)
	panel.add.focus()
}
