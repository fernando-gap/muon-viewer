import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

export async function importConverted({ bytes, title, convertedDir, metadataManager }) {
	const hash = crypto.createHash('sha256').update(bytes).digest('hex')
	const existing = metadataManager.getMetadata(hash)
	if (existing !== undefined) return existing

	const file = path.join(convertedDir, `${hash}.pdf`)
	await writeComplete(file, bytes)

	try {
		return metadataManager.createMetadata({ hash, title, url: file, provider: 'local' })
	} catch (error) {
		await fs.rm(file, { force: true })
		throw error
	}
}

async function writeComplete(file, bytes) {
	const temporary = `${file}.${crypto.randomUUID()}.tmp`

	await fs.mkdir(path.dirname(file), { recursive: true })

	try {
		await fs.writeFile(temporary, bytes)
		await fs.rename(temporary, file)
	} catch (error) {
		await fs.rm(temporary, { force: true })
		throw error
	}
}

export function isConverted(file, convertedDir) {
	const relative = path.relative(convertedDir, file)

	return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}

export async function removeConverted(file, convertedDir) {
	if (!isConverted(file, convertedDir)) return

	await fs.rm(file, { force: true })
}
