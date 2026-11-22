import express from 'express'
import fs from 'node:fs'
import stream from 'node:stream/promises'

export default function providerLocal(callback) {
	const app = express()

	app.get("/", async (req, res) => {
		const data = JSON.parse(Buffer.from(req.query.data, "base64url").toString("utf-8"))
		stream.pipeline(fs.createReadStream(data.url), res)
	})

	app.get("/list", (req, res) => {
	})

	const server = app.listen(0, () => {
		callback(server.address().port)
	})

	return app;
}

providerLocal((port) => console.log("started on ", port))
