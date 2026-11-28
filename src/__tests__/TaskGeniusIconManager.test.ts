import type TaskProgressBarPlugin from "../index";
import type { TaskStatusConfig } from "../common/setting-definition";
import {
	STATUS_CATEGORY_ATTR,
	TASK_GENIUS_ICONS_BODY_CLASS,
	TaskGeniusIconManager,
	buildStatusCategoryMap,
	getCheckboxTaskMark,
	markTaskCheckboxesIn,
} from "../managers/icon-manager";

const DEFAULT_TASK_STATUSES: TaskStatusConfig = {
	completed: "x|X",
	inProgress: ">|/",
	abandoned: "-",
	planned: "?",
	notStarted: " ",
};

type WindowEventHandler = (win: unknown, popout: { document: Document }) => void;

function createPlugin(enableTaskGeniusIcons = true) {
	const handlers: Record<string, WindowEventHandler[]> = {};
	const workspace = {
		containerEl: document.createElement("div"),
		on: jest.fn((name: string, callback: WindowEventHandler) => {
			(handlers[name] ??= []).push(callback);
			return {
				unload: () => {
					handlers[name] = handlers[name].filter(
						(handler) => handler !== callback,
					);
				},
			};
		}),
		iterateAllLeaves: jest.fn(),
	};
	const settings = {
		enableTaskGeniusIcons,
		taskStatuses: { ...DEFAULT_TASK_STATUSES },
	};
	const plugin = {
		app: { workspace },
		settings,
	} as unknown as TaskProgressBarPlugin;
	const trigger = (name: string, popout: { document: Document }) =>
		(handlers[name] ?? []).forEach((handler) => handler({}, popout));
	return { plugin, settings, trigger };
}

/** MutationObserver callbacks run after the current task's microtasks. */
function flushMutations(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

function html(markup: string): HTMLElement {
	const container = document.createElement("div");
	container.innerHTML = markup;
	return container;
}

function status(el: Element | null): string | null {
	return el?.getAttribute(STATUS_CATEGORY_ATTR) ?? null;
}

// Task checkboxes as each surface renders them.
const LIVE_PREVIEW_TASK = `
	<div class="cm-line HyperMD-task-line" data-task="x">
		<label class="task-list-label" contenteditable="false"><input class="task-list-item-checkbox" type="checkbox" data-task="x"></label>
		<span>done in Live Preview</span>
	</div>`;
const READING_VIEW_TASK = `
	<ul class="contains-task-list">
		<li class="task-list-item" data-task="/"><input class="task-list-item-checkbox" type="checkbox">doing in Reading view</li>
	</ul>`;
const READING_VIEW_LOOSE_TASK = `
	<ul class="contains-task-list">
		<li class="task-list-item" data-task="-"><p><input class="task-list-item-checkbox" type="checkbox">abandoned in a loose list</p></li>
	</ul>`;
// A plugin's README in Settings → Community plugins → Browse (#348)
const COMMUNITY_README_TASK = `
	<div class="modal mod-community-plugin">
		<div class="community-modal-readme markdown-rendered">
			<ul class="contains-task-list">
				<li class="task-list-item is-checked" data-task="x"><input class="task-list-item-checkbox" type="checkbox" checked="">done in a README</li>
			</ul>
		</div>
	</div>`;

describe("buildStatusCategoryMap", () => {
	it("maps every configured mark to its status category", () => {
		const categories = buildStatusCategoryMap(DEFAULT_TASK_STATUSES);

		expect(categories).toEqual(
			new Map([
				["x", "completed"],
				["X", "completed"],
				[">", "inProgress"],
				["/", "inProgress"],
				["-", "abandoned"],
				["?", "planned"],
				[" ", "notStarted"],
			]),
		);
	});

	it("gives a mark configured under two categories the last one", () => {
		const categories = buildStatusCategoryMap({
			...DEFAULT_TASK_STATUSES,
			planned: "?|-",
		});

		expect(categories.get("-")).toBe("planned");
	});

	it("ignores keys that are not status categories", () => {
		const categories = buildStatusCategoryMap({
			...DEFAULT_TASK_STATUSES,
			custom: "!",
		} as TaskStatusConfig);

		expect(categories.has("!")).toBe(false);
	});
});

describe("marking task checkboxes", () => {
	const categories = buildStatusCategoryMap(DEFAULT_TASK_STATUSES);

	it("reads the mark from the checkbox, its list item, or the list item around its paragraph", () => {
		const root = html(
			LIVE_PREVIEW_TASK + READING_VIEW_TASK + READING_VIEW_LOOSE_TASK,
		);
		const [livePreview, reading, loose] = Array.from(
			root.querySelectorAll("input"),
		);

		expect(getCheckboxTaskMark(livePreview)).toBe("x");
		expect(getCheckboxTaskMark(reading)).toBe("/");
		expect(getCheckboxTaskMark(loose)).toBe("-");
	});

	it("marks Live Preview, Reading view and Task Genius view checkboxes with their category", () => {
		const root = html(
			LIVE_PREVIEW_TASK + READING_VIEW_TASK + READING_VIEW_LOOSE_TASK,
		);
		// As createTaskCheckbox() renders it in Task Genius views
		const viewCheckbox = document.createElement("input");
		viewCheckbox.className = "task-list-item-checkbox";
		viewCheckbox.setAttribute("type", "checkbox");
		viewCheckbox.dataset.task = "?";
		root.append(viewCheckbox);

		markTaskCheckboxesIn(root, categories);

		const [livePreview, reading, loose] = Array.from(
			root.querySelectorAll("input"),
		);
		expect(status(livePreview)).toBe("completed");
		expect(status(reading)).toBe("inProgress");
		expect(status(loose)).toBe("abandoned");
		expect(status(viewCheckbox)).toBe("planned");
	});

	it("only writes to checkboxes, never to the editor line or list item", () => {
		const root = html(LIVE_PREVIEW_TASK + READING_VIEW_TASK);

		markTaskCheckboxesIn(root, categories);

		expect(root.querySelectorAll(`[${STATUS_CATEGORY_ATTR}]`)).toHaveLength(
			2,
		);
		root.querySelectorAll(`[${STATUS_CATEGORY_ATTR}]`).forEach((el) =>
			expect(el.localName).toBe("input"),
		);
	});

	it("leaves unconfigured marks and non-task checkboxes unmarked", () => {
		const root = html(`
			<ul><li class="task-list-item" data-task="!"><input type="checkbox"></li></ul>
			<label><input type="checkbox" class="setting-checkbox"></label>`);

		markTaskCheckboxesIn(root, categories);

		expect(root.querySelectorAll(`[${STATUS_CATEGORY_ATTR}]`)).toHaveLength(
			0,
		);
	});

	it("leaves the checkboxes of a README in the community browser unmarked (#348)", () => {
		const root = html(COMMUNITY_README_TASK + READING_VIEW_TASK);

		markTaskCheckboxesIn(root, categories);

		const [readme, reading] = Array.from(root.querySelectorAll("input"));
		expect(status(readme)).toBeNull();
		expect(status(reading)).toBe("inProgress");
	});
});

describe("TaskGeniusIconManager", () => {
	let manager: TaskGeniusIconManager | null = null;

	afterEach(() => {
		manager?.unload();
		manager = null;
		document.body.innerHTML = "";
		document.body.className = "";
	});

	function load(plugin: TaskProgressBarPlugin) {
		manager = new TaskGeniusIconManager(plugin);
		manager.load();
		return manager;
	}

	it("creates no style element and leaves the document's stylesheets alone", () => {
		const createElement = jest.spyOn(document, "createElement");
		const headBefore = document.head.innerHTML;
		const sheetsBefore = document.styleSheets.length;
		const { plugin } = createPlugin();

		load(plugin);
		manager?.update();

		expect(createElement).not.toHaveBeenCalledWith("style");
		expect(document.querySelectorAll("style")).toHaveLength(0);
		expect(document.head.innerHTML).toBe(headBefore);
		expect(document.styleSheets.length).toBe(sheetsBefore);
		createElement.mockRestore();
	});

	it("turns the icons on and marks the checkboxes already on screen", () => {
		document.body.append(html(LIVE_PREVIEW_TASK + READING_VIEW_TASK));
		const { plugin } = createPlugin();

		load(plugin);

		expect(document.body.classList).toContain(TASK_GENIUS_ICONS_BODY_CLASS);
		const [livePreview, reading] = Array.from(
			document.body.querySelectorAll("input"),
		);
		expect(status(livePreview)).toBe("completed");
		expect(status(reading)).toBe("inProgress");
	});

	it("does nothing while the icons are off", () => {
		document.body.append(html(READING_VIEW_TASK));
		const { plugin } = createPlugin(false);

		load(plugin);

		expect(document.body.classList).not.toContain(
			TASK_GENIUS_ICONS_BODY_CLASS,
		);
		expect(status(document.querySelector("input"))).toBeNull();
	});

	it("marks checkboxes rendered later", async () => {
		const { plugin } = createPlugin();
		load(plugin);

		document.body.append(html(READING_VIEW_LOOSE_TASK));
		await flushMutations();

		expect(status(document.querySelector("input"))).toBe("abandoned");
	});

	it("does not mark a README opened later in the community browser (#348)", async () => {
		const { plugin } = createPlugin();
		load(plugin);

		document.body.append(html(COMMUNITY_README_TASK));
		await flushMutations();

		expect(status(document.querySelector("input"))).toBeNull();
	});

	it("follows a task mark changed in place, on the checkbox or its list item", async () => {
		document.body.append(html(LIVE_PREVIEW_TASK + READING_VIEW_TASK));
		const { plugin } = createPlugin();
		load(plugin);
		const [livePreview, reading] = Array.from(
			document.body.querySelectorAll("input"),
		);

		livePreview.setAttribute("data-task", " ");
		reading.parentElement?.setAttribute("data-task", "x");
		await flushMutations();

		expect(status(livePreview)).toBe("notStarted");
		expect(status(reading)).toBe("completed");

		reading.parentElement?.removeAttribute("data-task");
		await flushMutations();

		expect(status(reading)).toBeNull();
	});

	it("re-marks checkboxes when the configured marks change", () => {
		document.body.append(
			html(
				`<ul><li class="task-list-item" data-task="!"><input type="checkbox"></li></ul>`,
			),
		);
		const { plugin, settings } = createPlugin();
		load(plugin);
		const checkbox = document.querySelector("input");
		expect(status(checkbox)).toBeNull();

		settings.taskStatuses.planned = "?|!";
		manager?.update();
		expect(status(checkbox)).toBe("planned");

		settings.taskStatuses.planned = "?";
		manager?.update();
		expect(status(checkbox)).toBeNull();
	});

	it("turns the icons off and stops marking when disabled", async () => {
		document.body.append(html(READING_VIEW_TASK));
		const { plugin, settings } = createPlugin();
		load(plugin);

		settings.enableTaskGeniusIcons = false;
		manager?.update();
		document.body.append(html(LIVE_PREVIEW_TASK));
		await flushMutations();

		expect(document.body.classList).not.toContain(
			TASK_GENIUS_ICONS_BODY_CLASS,
		);
		expect(document.querySelectorAll(`[${STATUS_CATEGORY_ATTR}]`)).toHaveLength(
			0,
		);
	});

	it("cleans up when unloaded", () => {
		document.body.append(html(READING_VIEW_TASK));
		const { plugin } = createPlugin();
		load(plugin).unload();
		manager = null;

		expect(document.body.classList).not.toContain(
			TASK_GENIUS_ICONS_BODY_CLASS,
		);
		expect(status(document.querySelector("input"))).toBeNull();
	});

	it("covers popout windows from when they open until they close", async () => {
		const { plugin, trigger } = createPlugin();
		load(plugin);
		const popoutDocument = document.implementation.createHTMLDocument("");
		popoutDocument.body.innerHTML = READING_VIEW_TASK;

		trigger("window-open", { document: popoutDocument });
		popoutDocument.body.insertAdjacentHTML(
			"beforeend",
			READING_VIEW_LOOSE_TASK,
		);
		await flushMutations();

		const [reading, loose] = Array.from(
			popoutDocument.body.querySelectorAll("input"),
		);
		expect(popoutDocument.body.classList).toContain(
			TASK_GENIUS_ICONS_BODY_CLASS,
		);
		expect(status(reading)).toBe("inProgress");
		expect(status(loose)).toBe("abandoned");

		trigger("window-close", { document: popoutDocument });

		expect(popoutDocument.body.classList).not.toContain(
			TASK_GENIUS_ICONS_BODY_CLASS,
		);
		expect(status(reading)).toBeNull();
	});
});
