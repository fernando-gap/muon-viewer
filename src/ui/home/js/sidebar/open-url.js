export function openUrlHtml(strings) {
	return `
		<dialog id="dialog-open-url" closedby="closerequest">
			<form id="open-url-form" class="open-url-form" novalidate>
				<h2>${strings.urlTitle}</h2>
				<label>
					${strings.urlLabel}
					<input type="url" id="open-url-input" placeholder="https://example.com/article" autocomplete="off">
				</label>
				<p id="open-url-error" role="alert"></p>
				<div class="open-url-actions">
					<button type="button" id="open-url-cancel">${strings.cancel}</button>
					<button type="submit" id="open-url-submit">${strings.submit}</button>
				</div>
			</form>
		</dialog>
	`
}

export function wireOpenUrl(root, strings) {
	const dialog = root.getElementById('dialog-open-url')
	const form = root.getElementById('open-url-form')
	const input = root.getElementById('open-url-input')
	const error = root.getElementById('open-url-error')
	const submit = root.getElementById('open-url-submit')
	const messages = {
		'invalid-url': strings.urlHint,
		failed: strings.convertFailed,
		busy: strings.convertFailed,
		cancelled: ''
	}
	let pending = false
	// Closing the dialog abandons the running submission, so its late result is ignored.
	let attempt = 0

	function setPending(value) {
		pending = value
		input.disabled = value
		submit.disabled = value
		submit.textContent = value ? strings.converting : strings.submit
	}

	root.getElementById('open-url').addEventListener('click', () => {
		input.value = ''
		error.textContent = ''
		dialog.showModal()
		input.focus()
	})

	root.getElementById('open-url-cancel').addEventListener('click', () => dialog.close())

	dialog.addEventListener('close', () => {
		if (!pending) return

		attempt++
		setPending(false)
		window.electron.cancelConversion()
	})

	form.addEventListener('submit', async (event) => {
		event.preventDefault()
		if (pending) return

		error.textContent = ''
		setPending(true)

		const mine = ++attempt
		let result
		try {
			result = await window.electron.convertUrl(input.value.trim())
		} catch (error) {
			if (mine === attempt) setPending(false)
			throw error
		}
		if (mine !== attempt) return

		setPending(false)

		if (result.error) {
			error.textContent = messages[result.error]
			input.focus()
			return
		}

		dialog.close()
		window.electron.createAndSelectTab(result.metadata)
	})
}
