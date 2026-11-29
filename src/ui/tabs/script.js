
function createTab(key, title) {
	const tabHeader = document.getElementById("header")
	const dragSpace = document.getElementById("drag-space")

	const tabChild = document.createElement("div")
	const tabInner = document.createElement("div")
	const tabTitle = document.createElement("div")
	const tabClose = document.createElement("div")

	const closeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
	const svgPath = document.createElementNS("http://www.w3.org/2000/svg", "path")

	tabChild.id = key
	tabTitle.textContent = title

	closeSvg.setAttribute("viewBox", "0 0 16 16");
	closeSvg.setAttribute("width", "12");
	closeSvg.setAttribute("height", "12");

	svgPath.setAttribute("d", "M3 3L13 13M13 3L3 13");
	svgPath.setAttribute("fill", "none");
	svgPath.setAttribute("stroke", "currentColor");
	svgPath.setAttribute("stroke-width", "1.5");

	tabChild.classList.add("tab-child")
	tabInner.classList.add("tab-inner")
	tabTitle.classList.add("tab-title")
	tabClose.classList.add("tab-close")

	closeSvg.append(svgPath)
	tabClose.append(closeSvg)
	tabInner.append(tabTitle, tabClose)
	tabChild.append(tabInner)
	tabHeader.append(tabChild, dragSpace)

	tabTitle.addEventListener("click", (_) => focusTab(key))
	tabClose.addEventListener("click", (_) => closeTab(key))

}

function closeTab(key) {
	document.getElementById(key).remove();
	window.electron.removeTab(key);
}

function selectTab(key) {
	const tab = document.getElementById(key)
	const selected = document.querySelectorAll(".tab-selected")

	for (const current of selected) {
		current.classList.remove("tab-selected")
	}

	tab.classList.add("tab-selected")
}

function focusTab(key) {
	selectTab(key)
	window.electron.focusTab(key)
}


window.addEventListener("DOMContentLoaded", () => {

	createTab("home", "Home");
	selectTab("home")

	window.electron.onCreateTab((metadata) => {
		createTab(metadata.tabKey, metadata.title)
	})

	window.electron.onSelectTab((key) => {
		const selectedTab = document.querySelector(".tab-selected")
		const targetTab = document.getElementById(key)

		if (selectedTab == targetTab) return;

		selectTab(key)
	})
})
