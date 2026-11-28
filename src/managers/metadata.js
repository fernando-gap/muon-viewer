import crypto from 'node:crypto'
import stream from 'node:stream/promises'
import { createReadStream } from 'node:fs'

export class MetadataManager {
	constructor(db) {
		this._db = db
	}

	createMetadata(options) {

		const columns = []
		const values = []

		for (const key of Object.keys(options)) {
			columns.push(key)
			values.push(":" + key)
		}

		const insert = this._db.prepare(`
			INSERT INTO metadata (${columns.join()})
			VALUES (${values.join()})
			RETURNING *
		`)

		return insert.get(options)
	}

	getMetadata(hash) {
		return this._db.prepare("SELECT * FROM metadata WHERE hash = :hash ").get({ hash })
	}

	getAllMetadata() {
		return this._db.prepare("SELECT * FROM metadata").all()
	}

	delete(hash) {
		return this._db.prepare(`
			DELETE FROM metadata
			WHERE hash = :hash
		`).run({ hash: hash })
	}

	getRecentlyOpened() {
		return this._db.prepare(`
			SELECT * FROM metadata
			WHERE opened_at IS NOT NULL 
			ORDER BY opened_at DESC LIMIT 20;
		`).all()
	}

	updateMetadata(options) {
		
		const setValues = []
		const prepared = {}

		for (const [key, value] of Object.entries(options.values)) {
			setValues.push(`${key} = :${key}`)
			prepared[key] = value;
		}


		const update = this._db.prepare(`
			UPDATE metadata
			SET ${setValues.join()}
			WHERE ${options.where.key} = '${options.where.value.replaceAll("'", "''")}'
			RETURNING *;
		`)

		return update.get(prepared)
	}

	static async hashFile(filePath) {
	  const hash = crypto.createHash('sha256');
	  await stream.pipeline(createReadStream(filePath), hash);
	  return hash.digest('hex');
	}

	static getCurrentTimestamp() {
		return new Date().toISOString().slice(0, 19).replace('T', ' ');
	}
}
