
function createTemplate(html) {
	const t = document.createElement("template")
	t.innerHTML = html
	return t.content
}


function addMenu(options, addContentCallback, afterCallback) {
	const parentSidebarEl = document.getElementById(options.parentSidebarId);
	const parentContentEl = document.getElementById(options.parentContentId);

	const sidebarTag = options.sidebarTag || "div"
	const contentTag = options.contentTag || "div"

	const sidebarEl = document.createElement(sidebarTag)
	const contentEl = document.createElement(contentTag)

	sidebarEl.textContent = options.name;
	if (options.sidebarId) sidebarEl.id = options.sidebarId
	if (options.label) {
		sidebarEl.title = options.label
		sidebarEl.setAttribute('aria-label', options.label)
	}

	sidebarEl.classList.add(options.sidebarClass)
	if (options.show) sidebarEl.classList.add(options.sidebarSelectedClass)

	contentEl.classList.add(options.contentClass, options.show ? "box-shown" : "box-hidden")

	parentSidebarEl.append(sidebarEl)
	parentContentEl.append(contentEl)

	options = { contentEl, sidebarEl, ...options}


	sidebarEl.addEventListener("click", (event) => {

		options.prevSidebar = selectSidebar(options);

		if (options.listener !== undefined) {
			options.listener(event, options)
		} else {
			selectSidebarContent(options)
		}

		if (afterCallback !== undefined)
			afterCallback(options)
	})

	if (addContentCallback !== undefined)
		addContentCallback(options)
}

function addDropdown(options, addContentCallback) {
	const parentSidebarEl = document.getElementById(options.parentSidebarId);
	const parentContentEl = document.getElementById(options.parentContentId);

	const sidebarTag = options.sidebarTag || "option"
	const contentTag = options.contentTag || "div"

	const sidebarEl = document.createElement(sidebarTag)
	sidebarEl.value = options.value

	const contentEl = document.createElement(contentTag)
	contentEl.id = `${options.parentContentId}-${options.value}`

	sidebarEl.textContent = options.name;

	sidebarEl.classList.add(options.sidebarClass)
	if (options.show) sidebarEl.classList.add(options.sidebarSelectedClass)

	contentEl.classList.add(options.contentClass, options.show ? "box-shown" : "box-hidden")

	parentSidebarEl.append(sidebarEl)
	parentContentEl.append(contentEl)

	options = { contentEl, sidebarEl, ...options}

	if (addContentCallback !== undefined)
		addContentCallback(options)

	if (parentSidebarEl.onchange == null) {
		parentSidebarEl.onchange = (e) => {
			selectDropdown({ ...options, id: `${options.parentContentId}-${e.target.value}` })
		}
	}
}

function selectDropdown(options) {
	const contentEls = document.querySelectorAll("." + options.contentClass);
	const contentToBeShown = document.getElementById(options.id)

	for (const el of contentEls) {
		el.classList.remove("box-shown")
		el.classList.add("box-hidden")
	}

	contentToBeShown.classList.remove("box-hidden")
	contentToBeShown.classList.add("box-shown")
}

function selectSidebarContent(options) {
	const contentEls = document.querySelectorAll("." + options.contentClass);
	const previousContentEl = document.querySelector(`.${options.contentClass}.box-shown`)

	for (const el of contentEls) {
		el.classList.remove("box-shown")
		el.classList.add("box-hidden")
	}

	options.contentEl.classList.remove("box-hidden")
	options.contentEl.classList.add("box-shown")

	return previousContentEl;
}

function selectSidebar(options) {
	const sidebarEls = document.querySelectorAll("." + options.sidebarClass);
	const previousSidebarEl = document.querySelector("." + options.sidebarSelectedClass)

	for (const el of sidebarEls) {
		el.classList.remove(options.sidebarSelectedClass)
	}

	options.sidebarEl.classList.add(options.sidebarSelectedClass)

	return previousSidebarEl;
}

function formatDate(date, strings) {
	if (!date) return;

	const docDate = new Date(date);
	const current = new Date();

	if (current.toLocaleDateString() === docDate.toLocaleDateString()) {
		return strings.today
	} 

	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	if (docDate.toDateString() === yesterday.toDateString())
		return strings.yesterday;


	const month = strings.months[docDate.getMonth()];
	return `${docDate.getDate()} ${month}. ${docDate.getFullYear()}`;

}

export {
	createTemplate,
	addMenu,
	addDropdown,
	selectDropdown,
	selectSidebar,
	selectSidebarContent,
	formatDate
}
