import providerLocal from './local.js'

let provider = null;

process.parentPort.on("message", (event) => {
	if (event.data.type === "change") {

		console.log("change provider: ", event)

		if (provider !== null)
			provider.close();

		if (event.data.provider === "local") {
			provider = providerLocal((port) => {
				process.parentPort.postMessage({
					type: "port",
					port: port
				})
			})
		}

	}
})

process.parentPort.postMessage({ type: "ready" })
