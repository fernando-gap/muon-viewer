
function createTab(key, title) {
	const tabHeader = document.getElementById("header")
	const dragSpace = document.getElementById("drag-space")

	const tabChild = document.createElement("div")
	const tabInner = document.createElement("div")
	const tabTitle = document.createElement("div")
	const tabClose = document.createElement("div")

	const svgClose = document.createElementNS("http://www.w3.org/2000/svg", "svg")
	const svgPath = document.createElementNS("http://www.w3.org/2000/svg", "path")

	tabChild.id = key
	tabChild.draggable = true
	tabTitle.textContent = title

	svgClose.setAttribute("viewBox", "0 0 16 16");
	svgClose.setAttribute("width", "12");
	svgClose.setAttribute("height", "12");

	svgPath.setAttribute("d", "M3 3L13 13M13 3L3 13");
	svgPath.setAttribute("fill", "none");
	svgPath.setAttribute("stroke", "currentColor");
	svgPath.setAttribute("stroke-width", "1.5");

	tabChild.classList.add("tab-child")
	tabInner.classList.add("tab-inner")
	tabTitle.classList.add("tab-title")
	tabClose.classList.add("tab-close")

	svgClose.append(svgPath)
	tabClose.append(svgClose)
	tabInner.append(tabTitle, tabClose)
	tabChild.append(tabInner)
	tabHeader.append(tabChild, dragSpace)

	tabChild.addEventListener("click", (_) => focusTab(key))
	tabClose.addEventListener("click", (_) => closeTab(key))

	tabChild.addEventListener("dragstart", (e) => {
		e.dataTransfer.setData("text/plain", tabChild.id)
	})

	tabChild.addEventListener("dragend", (e) => {

	})

}

function closeTab(key) {
	document.getElementById(key).remove();
	window.electron.removeTab(key);
}

function selectTab(key) {
	const tab = document.getElementById(key)
	const selected = document.querySelectorAll(".tab-selected")

	if (tab === null) return;

	for (const current of selected) {
		current.classList.remove("tab-selected")
	}

	tab.classList.add("tab-selected")
}

function focusTab(key) {
	selectTab(key)
	window.electron.focusTab(key)
}


window.addEventListener("DOMContentLoaded", async () => {
	const { language, strings } = await window.electron.getTranslations('tabs')
	document.documentElement.lang = language

	createTab("home", strings.home);
	selectTab("home")

	const header = document.getElementById("header");

	header.addEventListener("dragover", (e) => {
		e.preventDefault()
	})

	header.addEventListener("drop", (e) => {
		const dragged = document.getElementById(e.dataTransfer.getData("text/plain"))
		const target = e.target.closest("div.tab-child")


		const { left, width } = target.getBoundingClientRect();
		const oldX = dragged.getBoundingClientRect().left;

		const moveLeft = e.clientX < left + width / 2;

		if (moveLeft) {
			target.before(dragged)
		} else {
			target.after(dragged)
		}

		const newX = dragged.getBoundingClientRect().left;

		dragged.animate(
		  [
			{ transform: `translateX(${oldX - newX}px)` },
			{ transform: "translateX(0)" },
		  ],
		  {
			duration: 160,
			easing: "ease-out",
		  }
		);

	})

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
