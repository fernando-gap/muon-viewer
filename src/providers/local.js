import express from 'express'
import fs from 'node:fs'
import stream from 'node:stream/promises'

export default function providerLocal(callback) {
	const app = express()

	app.get("/:pdf", async (req, res) => {
		stream.pipeline(fs.createReadStream(req.params.pdf), res)
	})

	app.get("/list", (req, res) => {
	})

	const server = app.listen(0, () => {
		callback(server.address().port)
	})

	return app;
}
