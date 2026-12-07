import { tagElement } from '../tags.js'

export function submenuPosition(anchor, size, width, height) {
	const left = anchor.right + 5 + size.width <= width - 8
		? anchor.right + 5 : anchor.left - size.width - 5
	return {
		left: Math.max(8, Math.min(left, width - size.width - 8)),
		top: Math.max(8, Math.min(anchor.top, height - size.height - 8))
	}
}

export function createTagSubmenu(menu, parent, actions, strings) {
	const view = createSubmenuControls(menu, parent, actions, strings)

	view.search.addEventListener('input', () => refreshSubmenu(view))
	view.popover.addEventListener('keydown', event => handleSubmenuKey(view, event))
	menu.addEventListener('toggle', event => {
		if (event.newState === 'closed') closeSubmenu(view)
	})
	document.addEventListener('pointerdown', event => dismissSubmenu(view, event))

	return {
		close: () => closeSubmenu(view),
		refresh: () => refreshSubmenu(view),
		open: hash => openSubmenu(view, hash)
	}
}

function createSubmenuControls(menu, parent, actions, strings) {
	const popover = tagElement('div', 'tag-submenu')
	popover.id = 'tag-submenu'
	popover.setAttribute('popover', 'manual')
	popover.setAttribute('aria-label', strings.title)

	const search = tagElement('input', 'dropdown-input')
	search.type = 'search'
	search.id = 'tag-submenu-search'
	search.placeholder = strings.search
	search.setAttribute('aria-label', strings.search)

	const entries = tagElement('div', 'tag-entries dropdown-scroll')
	entries.id = 'tag-submenu-entries'
	entries.setAttribute('role', 'menu')
	entries.setAttribute('aria-label', strings.title)

	const hint = tagElement('div', 'tag-limit', strings.limit.replace('{limit}', actions.state.limit))
	const error = tagElement('p', 'tag-error')
	error.id = 'tag-submenu-error'
	error.setAttribute('role', 'alert')

	popover.append(search, entries, hint, error)
	menu.append(popover)

	parent.setAttribute('aria-haspopup', 'menu')
	parent.setAttribute('aria-controls', popover.id)
	parent.setAttribute('aria-expanded', 'false')

	return { menu, parent, actions, strings, popover, search, entries, error, session: null }
}

function openSubmenu(view, hash) {
	view.session = { hash }
	view.search.value = ''
	view.error.textContent = ''

	refreshSubmenu(view)
	view.popover.showPopover()
	positionSubmenu(view)

	view.parent.setAttribute('aria-expanded', 'true')
	view.search.focus()
}

function closeSubmenu(view) {
	view.session = null
	view.popover.hidePopover()
	view.parent.setAttribute('aria-expanded', 'false')
}

function positionSubmenu(view) {
	const viewport = document.documentElement
	const size = view.popover.getBoundingClientRect()
	const anchor = view.menu.getBoundingClientRect()
	const position = submenuPosition(anchor, size, viewport.clientWidth, viewport.clientHeight)

	view.popover.style.top = `${position.top}px`
	view.popover.style.left = `${position.left}px`
}

function refreshSubmenu(view) {
	if (!view.session) return

	const opening = view.session
	const { tags, assignments } = view.actions.state
	const focusedId = document.activeElement?.dataset.tagOption
	const checked = new Set(assignments.filter(item => item.hash === opening.hash).map(item => item.tag_id))
	const matches = tags.filter(tag => tag.name.toLowerCase().includes(view.search.value.toLowerCase()))

	view.entries.replaceChildren()

	if (!matches.length) {
		const message = tags.length ? view.strings.noMatch : view.strings.empty
		view.entries.append(tagElement('p', 'tag-empty', message))
		return
	}

	for (const tag of matches) {
		const button = createTagOption(view, tag, opening, checked)
		view.entries.append(button)

		if (focusedId === String(tag.id) && !button.disabled) button.focus()
	}
}

function createTagOption(view, tag, opening, checked) {
	const selected = checked.has(tag.id)
	const button = tagElement('button', 'tag-option')
	button.type = 'button'
	button.dataset.tagOption = String(tag.id)
	button.disabled = !selected && checked.size >= view.actions.state.limit

	button.setAttribute('role', 'menuitemcheckbox')
	button.setAttribute('aria-label', tag.name)
	button.setAttribute('aria-checked', String(selected))

	const tick = tagElement('span', 'tag-tick', selected ? '✓' : '')
	tick.setAttribute('aria-hidden', 'true')
	button.append(tick, createTagChip(tag))

	button.addEventListener('pointerdown', event => event.preventDefault())
	button.addEventListener('click', () => {
		if (view.actions.pending || button.disabled) return
		return assignTag(view, opening, tag.id, !selected)
	})

	return button
}

async function assignTag(view, opening, id, assigned) {
	view.error.textContent = ''
	view.popover.setAttribute('aria-busy', 'true')

	const failure = await view.actions.assign(opening.hash, id, assigned)
	view.popover.setAttribute('aria-busy', 'false')

	// A later opening must not receive the previous request's UI effects.
	if (view.session !== opening) return

	view.error.textContent = failure ? view.strings.errors[failure] : ''
	refreshSubmenu(view)
}

function handleSubmenuKey(view, event) {
	if (event.key !== 'Escape') return

	event.preventDefault()
	event.stopPropagation()
	closeSubmenu(view)
	view.parent.focus()
}

function dismissSubmenu(view, event) {
	if (!view.session || view.menu.contains(event.target)) return

	closeSubmenu(view)
	view.menu.hidePopover()
}

export function createTagChip(tag) {
	const chip = tagElement('span', 'tag-chip', tag.name)
	chip.style.backgroundColor = tag.color
	chip.title = tag.name
	chip.setAttribute('aria-label', tag.name)
	return chip
}
