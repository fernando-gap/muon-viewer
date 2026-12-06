import { MetadataManager } from './metadata.js'

export class AnnotationStorage {
	constructor(db) {
		this._db = db
		// Open viewers retain IDs until app exit, even after the table is emptied.
		this._nextId = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS id FROM annotation').get().id
	}

	save(annotation, metadata)  {
		const prepare = this._db.prepare(`
			INSERT INTO annotation (id, hash, storage, type, page, annotation)
			VALUES (:id, :hash, :storage, :type, :page, :annotation)
			RETURNING *;
		`)

		return prepare.get({
			id: this._nextId++,
			hash: metadata.hash,
			storage: "local",
			type: annotation.annotationType,
			page: annotation.pageIndex,
			annotation: JSON.stringify(annotation)
		})
	}

	update(id, annotation)  {
		const prepare = this._db.prepare(`
			UPDATE annotation 
			SET annotation = :annotation, updated_at = :updated_at
			WHERE id = :id
		`)

		prepare.run({
			id: id,
			annotation: JSON.stringify(annotation),
			updated_at: MetadataManager.getCurrentTimestamp()
		})
	}

	getPage(hash, pageIndex) {
		return this._db.prepare(`
			SELECT * FROM annotation
			WHERE hash = :hash and page = :page
		`).all({
			hash: hash,
			page: pageIndex,
		})
	}

	get(id, { include = ["annotation"]} = {}) {

		const annotation = this._db.prepare(`
			SELECT ${include.join(",")} FROM annotation a
			WHERE id = :id
		`).get({ id })

		if (annotation === undefined) return undefined

		if (annotation.annotation !== undefined)
			annotation.annotation = JSON.parse(annotation.annotation)

		return annotation
	}


	listAnnotations() {
		return this._db.prepare(`
			SELECT * FROM annotation a
			JOIN metadata m ON a.hash = m.hash
		`).all().map(row => ({ ...row, annotation: JSON.parse(row.annotation)}))
	}


	deleteAll() {
		this._db.prepare('DELETE FROM annotation').run()
	}

	delete(id) {
		this._db.prepare(`
			DELETE FROM annotation
			WHERE id = :id
		`).run({ id: id })
	}
}
