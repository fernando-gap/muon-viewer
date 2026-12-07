export class LocalizationManager {
	constructor(settingsManager, catalog) {
		const language = settingsManager.settings.language

		this._catalog = catalog
		this._settingsManager = settingsManager
		this.language = typeof language === 'string' && Object.hasOwn(catalog, language) ? language : 'en'
	}

	saveLanguage(language) {
		if (typeof language !== 'string' || !Object.hasOwn(this._catalog, language)) {
			throw new RangeError(`Unsupported interface language: ${language}`)
		}

		this._settingsManager.saveLanguage(language)
		return language
	}

	getTranslations(screen) {
		const screens = this._catalog[this.language].screens
		if (typeof screen !== 'string' || !Object.hasOwn(screens, screen)) {
			throw new RangeError(`Unknown translation screen: ${screen}`)
		}

		return {
			language: this.language,
			strings: screens[screen],
			languages: Object.entries(this._catalog).map(([id, locale]) => ({ id, name: locale.name }))
		}
	}
}
