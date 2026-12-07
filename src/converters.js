import electron from 'electron'

const CONVERSION_TIMEOUT_MS = 60000
const SCROLL_STEP = 600
const MAX_SCROLL_STEPS = 100
const IMAGE_WAIT_MS = 5000
const PARTITION = 'muon-convert'

const noMargins = { top: 0, bottom: 0, left: 0, right: 0 }

// Lazy images only load when scrolled into view. Images that are not displayed never load,
// and a stalled one must not hold the conversion.
const loadLazyContent = `(async () => {
	const root = document.documentElement
	for (let step = 0; step < ${MAX_SCROLL_STEPS} && scrollY + innerHeight < root.scrollHeight; step++) {
		scrollBy(0, ${SCROLL_STEP})
		await new Promise(resolve => setTimeout(resolve, 60))
	}
	const loading = [...document.images].filter(image => !image.complete && image.getClientRects().length > 0)
		.map(image => new Promise(resolve => { image.onload = image.onerror = resolve }))
	await Promise.race([Promise.all(loading), new Promise(resolve => setTimeout(resolve, ${IMAGE_WAIT_MS}))])
	scrollTo(0, 0)
})()`

export const converters = { url: { convert } }

export function isHttpUrl(text) {
	if (!URL.canParse(text)) return false

	const { protocol } = new URL(text)
	return protocol === 'http:' || protocol === 'https:'
}

// The page style is not a print option; it is applied as media emulation.
export function printOptions(options) {
	const print = {
		pageSize: options.pageSize,
		landscape: options.orientation === 'landscape',
		printBackground: options.printBackground
	}

	if (options.margins === 'none') print.margins = noMargins

	return print
}

async function convert(url, options, signal, timeoutMs = CONVERSION_TIMEOUT_MS) {
	if (!isHttpUrl(url)) throw new Error('Only http and https addresses can be converted')

	const stop = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
	stop.throwIfAborted()

	const win = createWindow()
	const session = win.webContents.session

	try {
		return await untilAborted(render(win.webContents, url, options), stop)
	} finally {
		win.destroy()
		await session.clearStorageData()
		await session.clearCache()
	}
}

async function render(contents, url, options) {
	let status = 0
	contents.once('did-navigate', (event, address, httpResponseCode) => { status = httpResponseCode })

	await contents.loadURL(url)
	if (status >= 400) throw new Error(`The page responded with HTTP ${status}`)

	if (options.pageStyle === 'screen') await emulateScreen(contents)
	await contents.executeJavaScript(loadLazyContent)

	return contents.printToPDF(printOptions(options))
}

async function emulateScreen(contents) {
	contents.debugger.attach('1.3')
	await contents.debugger.sendCommand('Emulation.setEmulatedMedia', { media: 'screen' })
}

function createWindow() {
	const win = new electron.BrowserWindow({
		show: false,
		width: 1280,
		height: 900,
		webPreferences: {
			sandbox: true,
			contextIsolation: true,
			nodeIntegration: false,
			backgroundThrottling: false,
			// A native dialog would otherwise appear over a window nobody sees.
			disableDialogs: true,
			partition: PARTITION
		}
	})
	const contents = win.webContents

	contents.setAudioMuted(true)
	contents.setWindowOpenHandler(() => ({ action: 'deny' }))
	contents.on('will-navigate', blockNonHttp)
	contents.on('will-redirect', blockNonHttp)
	lockSession(contents.session)

	return win
}

function lockSession(session) {
	session.removeAllListeners('will-download')
	session.on('will-download', event => event.preventDefault())
	session.setPermissionRequestHandler((webContents, permission, callback) => callback(false))
	session.setPermissionCheckHandler(() => false)
}

function blockNonHttp(event) {
	if (!isHttpUrl(event.url)) event.preventDefault()
}

// The work keeps a handler so a rejection after the abort is not reported as unhandled.
function untilAborted(work, signal) {
	return new Promise((resolve, reject) => {
		work.then(resolve, reject)

		if (signal.aborted) return reject(signal.reason)
		signal.addEventListener('abort', () => reject(signal.reason), { once: true })
	})
}
