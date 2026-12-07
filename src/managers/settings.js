import fs from 'node:fs'

export class SettingsManager {
	constructor(path, dir) {
		this._dir = dir
		this._path = path
		this.settings = this.defaultSettings()

		// Small startup configuration is loaded before providers or views use it.
		this.loadSettings()
	}

	loadSettings() {
		try {
			this.settings = JSON.parse(fs.readFileSync(this._path, 'utf8'))
		} catch (error) {
			if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error

			this.saveSettings()

			if (error instanceof SyntaxError) {
				console.warn(new Error(`Invalid settings JSON at ${this._path}; defaults saved.`, { cause: error }))
			}

			return
		}

		const themeMigrated = this.settings.theme?.page?.darkMode === undefined
		if (themeMigrated) this.migrateTheme()

		const convertersFilled = this.fillConverterDefaults()

		if (themeMigrated || convertersFilled) this.saveSettings()
	}

	fillConverterDefaults() {
		const defaults = this.defaultSettings().converters
		const saved = this.settings.converters ?? {}
		const filled = { ...saved }

		for (const [id, options] of Object.entries(defaults)) {
			filled[id] = { ...options, ...saved[id] }
		}

		const changed = JSON.stringify(filled) !== JSON.stringify(saved)
		this.settings.converters = filled

		return changed
	}

	migrateTheme() {
		const page = this.settings.theme?.page || {}
		const defaults = this.defaultSettings()
		const background = page.darkBackground ?? page.background
		const foreground = page.darkForeground ?? page.foreground

		this.settings.providers = { ...defaults.providers, ...this.settings.providers }
		this.settings.theme = { ...defaults.theme, ...this.settings.theme }
		this.settings.theme.highlight = { ...defaults.theme.highlight, ...this.settings.theme.highlight }

		// Legacy forceColors was a default, not an explicit dark-mode choice.
		this.settings.theme.page = {
			...defaults.theme.page,
			...page,
			darkMode: false,
			forceColors: false,
			background: defaults.theme.page.background,
			foreground: defaults.theme.page.foreground,
			darkBackground: /^#[0-9a-f]{6}$/i.test(background) ? background : defaults.theme.page.darkBackground,
			darkForeground: /^#[0-9a-f]{6}$/i.test(foreground) ? foreground : defaults.theme.page.darkForeground
		}
	}

	getSettings() {
		return this.settings
	}

	saveSettings() {
		fs.mkdirSync(this._dir, { recursive: true })
		fs.writeFileSync(this._path, JSON.stringify(this.settings))
	}

	saveLanguage(language) {
		// Persist only this preference, not runtime-only provider endpoints.
		const saved = JSON.parse(fs.readFileSync(this._path, 'utf8'))
		saved.language = language
		fs.writeFileSync(this._path, JSON.stringify(saved))
		this.settings.language = language
	}

	resetThemeColors() {
		const defaults = this.defaultSettings().theme
		const theme = this.settings.theme

		theme.highlight = defaults.highlight
		theme.page.darkBackground = defaults.page.darkBackground
		theme.page.darkForeground = defaults.page.darkForeground

		this.saveSettings()
		return theme
	}

	defaultSettings() {
		return {
			language: 'en',
			providers: {
				name: "local"
			},
			converters: {
				url: {
					pageSize: 'A4',
					orientation: 'portrait',
					margins: 'default',
					pageStyle: 'print',
					printBackground: true
				}
			},
			theme: {
				page: {
					background: 'Canvas',
					foreground: 'CanvasText',
					forceColors: false,
					darkMode: false,
					darkBackground: '#353538',
					darkForeground: '#c3c3c6'
				},
				highlight: {
					yellow: "#FFFF98",
					green: "#53FFBC",
					blue: "#80EBFF",
					pink: "#FFCBE6",
					red: "#FF4F5F",
					yellow_HCM: "#FFFF98",
					green_HCM: "#53FFBC",
					blue_HCM: "#80EBFF",
					pink_HCM: "#FFCBE6",
					red_HCM: "#FF4F5F"
				},
			}
		}
	}
}
