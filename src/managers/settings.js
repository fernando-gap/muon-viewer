import fs from 'node:fs/promises'

export class SettingsManager {

	constructor(path, dir) {
		this._path = path;
		this._dir = dir
		this.settings = null;
	}

	async getSettings() {
		if (this.settings !== null) return this.settings;

		let settings = this.settings;

		try {
			settings = JSON.parse(await fs.readFile(this._path, { encoding: 'utf-8' }))
		} catch(err) {
			settings = this.defaultSettings();
		}

		this.settings = settings;
		await this.saveSettings()

		return settings
	}

	async saveSettings() {
		await fs.mkdir(this._dir, { recursive: true })
		await fs.writeFile(this._path, JSON.stringify(this.settings))
	}

	defaultSettings() {
		return {
			providers: {
				name: "local"
			},
			theme: {
				page: {
					background: '#353538',
					foreground: '#c3c3c6',
					forceColors: true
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
