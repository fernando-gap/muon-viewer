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
			}
		}
	}
}
