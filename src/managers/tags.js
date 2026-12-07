import unidecode from 'unidecode'

export const TAG_COLORS = Object.freeze(['#FFFF98', '#53FFBC', '#80EBFF', '#FFCBE6', '#FF4F5F'])

export class TagManager {
	constructor(db) {
		this._db = db

		db.exec(`
			CREATE TABLE IF NOT EXISTS tags (
				id INTEGER PRIMARY KEY,
				name TEXT NOT NULL,
				color TEXT NOT NULL CHECK (
					color IN ('#FFFF98', '#53FFBC', '#80EBFF', '#FFCBE6', '#FF4F5F')
				)
			);
			CREATE TABLE IF NOT EXISTS metadata_tags (
				hash TEXT NOT NULL REFERENCES metadata(hash) ON DELETE CASCADE,
				tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
				PRIMARY KEY (hash, tag_id)
			) WITHOUT ROWID;
		`)
	}

	validateNameAndColor(name, color, id) {
		if (typeof name !== 'string' || !name.trim()) return 'emptyName'
		if (!TAG_COLORS.includes(color)) return 'invalidColor'

		const key = normalizeName(name)
		const tags = this._db.prepare('SELECT id, name FROM tags').all()
		const duplicate = tags.some(tag => tag.id !== id && normalizeName(tag.name) === key)

		return duplicate ? 'duplicateName' : null
	}

	createTag(name, color) {
		const error = this.validateNameAndColor(name, color)
		if (error) return { error }

		const insert = this._db.prepare(`
			INSERT INTO tags (name, color)
			VALUES (?, ?)
			RETURNING *
		`)
		const tag = insert.get(name.trim(), color)
		return { tag }
	}

	getTag(id) {
		if (!Number.isSafeInteger(id) || id < 1) return undefined
		return this._db.prepare('SELECT * FROM tags WHERE id = ?').get(id)
	}

	updateTag(id, name, color) {
		if (!this.getTag(id)) return { error: 'invalidTag' }

		const error = this.validateNameAndColor(name, color, id)
		if (error) return { error }

		const update = this._db.prepare(`
			UPDATE tags SET name = ?, color = ?
			WHERE id = ?
			RETURNING *
		`)
		const tag = update.get(name.trim(), color, id)
		return { tag }
	}

	deleteTag(id) {
		if (!this.getTag(id)) return { error: 'invalidTag' }

		this._db.prepare('DELETE FROM tags WHERE id = ?').run(id)
		return {}
	}

	setAssignment(hash, tagId, assigned) {
		if (typeof assigned !== 'boolean') return { error: 'invalidAssignment' }
		if (typeof hash !== 'string') return { error: 'invalidDocument' }

		const metadata = this._db.prepare('SELECT hash FROM metadata WHERE hash = ?').get(hash)
		if (!metadata) return { error: 'invalidDocument' }
		if (!this.getTag(tagId)) return { error: 'invalidTag' }

		if (!assigned) {
			this._db.prepare('DELETE FROM metadata_tags WHERE hash = ? AND tag_id = ?').run(hash, tagId)
			return {}
		}

		const existing = this._db.prepare(`
			SELECT tag_id FROM metadata_tags
			WHERE hash = ? AND tag_id = ?
		`).get(hash, tagId)
		if (existing) return {}

		const inserted = this._db.prepare(`
			INSERT INTO metadata_tags (hash, tag_id)
			SELECT ?, ? WHERE (SELECT count(*) FROM metadata_tags WHERE hash = ?) < 5
			RETURNING tag_id
		`).get(hash, tagId, hash)

		return inserted ? {} : { error: 'limitReached' }
	}

	getState() {
		return {
			tags: this._db.prepare('SELECT * FROM tags ORDER BY id').all(),
			assignments: this._db.prepare('SELECT hash, tag_id FROM metadata_tags ORDER BY hash, tag_id').all(),
			palette: [...TAG_COLORS],
			limit: 5
		}
	}
}

function normalizeName(name) {
	return unidecode(name).trim().toLowerCase()
}
