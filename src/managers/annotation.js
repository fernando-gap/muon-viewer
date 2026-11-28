import { MetadataManager } from './metadata.js'

export class AnnotationStorage {
	constructor(db) {
		this._db = db
	}

	save(annotation, metadata)  {
		const prepare = this._db.prepare(`
			INSERT INTO annotation (hash, storage, type, page, annotation)
			VALUES (:hash, :storage, :type, :page, :annotation)
			RETURNING *;
		`)

		return prepare.get({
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

	get(id) {
		const annotation = this._db.prepare(`
			SELECT annotation FROM annotation a
			WHERE id = :id
		`).get({ id })


		return JSON.parse(annotation.annotation)
	}


	listAnnotations() {
		return this._db.prepare(`
			SELECT * FROM annotation a
			JOIN metadata m ON a.hash = m.hash
		`).all().map(row => ({ ...row, annotation: JSON.parse(row.annotation)}))
	}


	delete(id) {
		this._db.prepare(`
			DELETE FROM annotation
			WHERE id = :id
		`).run({ id: id })
	}
}
