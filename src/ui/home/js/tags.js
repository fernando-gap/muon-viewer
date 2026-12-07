export function tagElement(tagName, className, text) {
	const element = document.createElement(tagName)
	if (className) element.className = className
	if (text !== undefined) element.textContent = text

	return element
}

export function tagPalette(colors, selected, strings, onSelect) {
	const palette = tagElement('div', 'tag-palette')
	palette.setAttribute('role', 'group')
	palette.setAttribute('aria-label', strings.color)

	for (const [index, color] of colors.entries()) {
		const button = tagElement('button', 'tag-color')
		button.type = 'button'
		button.dataset.color = color
		button.style.backgroundColor = color

		button.setAttribute('aria-pressed', String(color === selected))
		button.setAttribute('aria-label', strings.colorLabel.replace('{color}', strings.colors[index]))

		button.addEventListener('click', () => onSelect(color, palette))
		palette.append(button)
	}

	return palette
}

// The two Home panels share authoritative snapshots, never optimistic edits.
export function createTagActions(initialState, api, onChanged) {
	const actions = {
		state: initialState,
		pending: false,
		create: (name, color) => save(() => api.createTag(name, color)),
		update: (id, name, color) => save(() => api.updateTag(id, name, color)),
		delete: id => save(() => api.deleteTag(id)),
		assign: (hash, id, assigned) => save(() => api.setTagAssignment(hash, id, assigned))
	}

	async function save(write) {
		if (actions.pending) return 'saveFailed'

		actions.pending = true
		try {
			const result = await write()
			if (result.error) return result.error

			actions.state = result.state
			onChanged(result.state)

			return null
		} catch (error) {
			console.error('Could not save document tags:', error)
			return 'saveFailed'
		} finally {
			actions.pending = false
		}
	}

	return actions
}
