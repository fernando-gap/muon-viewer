export function getContentZoom(display) {
	const width = Math.round(display.bounds.width * display.scaleFactor)

	return width >= 1920 ? 1.1 : 1
}

export function watchContentZoom(window, home, screen) {
	const windowEvents = ['move', 'resize']
	const displayEvents = ['display-added', 'display-removed', 'display-metrics-changed']

	function update() {
		const display = screen.getDisplayMatching(window.getBounds())
		home.send('main-content-zoom', getContentZoom(display))
	}

	function stop() {
		for (const event of windowEvents) window.off(event, update)
		for (const event of displayEvents) screen.off(event, update)

		home.off('did-finish-load', update)
		home.off('destroyed', stop)
		window.off('closed', stop)
	}

	for (const event of windowEvents) window.on(event, update)
	for (const event of displayEvents) screen.on(event, update)

	home.on('did-finish-load', update)
	home.once('destroyed', stop)
	window.once('closed', stop)

	return stop
}
