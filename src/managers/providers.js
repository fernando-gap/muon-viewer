import { utilityProcess } from 'electron'

export class ProviderManager {

	constructor(options) {
		this._host = "localhost"
		this._port = null;


		options.onReady ||= (() => {});
		options.onPort ||= (() => {});

		this.options = options
	}

	createProvider() {
		this._provider = utilityProcess.fork(this.options.providerPath, [], { stdio: "pipe" });

		this._provider.stdout.on("data", chunk => console.log("provider:", chunk.toString()));
		this._provider.stderr.on("data", chunk => console.error("provider error:", chunk.toString()));
		this._provider.on("exit", code => console.log("provider exit:", code));

		this._provider.on("message", (message) => {
			if (message.type === "port") {
				this._port = message.port
				this.options.onPort(this.url)
			} else if (message.type === "ready") {
				this.options.onReady();
			}
		})
	}

	changeProvider(provider) {
		this._provider.postMessage({ type: "change", provider: provider })
	}

	get url () {
		return `http://${this._host}:${this._port}`
	}

	close() {
		this._provider.kill()
	}
}
