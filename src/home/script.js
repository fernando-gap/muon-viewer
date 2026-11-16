
window.addEventListener("DOMContentLoaded", () => {
	document.getElementById("test").addEventListener("click", () => {
		const metadata = {
			title: "hello world this is crazy",
			url: "somewhere.pdf"
		}
		window.electron.createAndSelectTab(metadata)
	})
}) 
