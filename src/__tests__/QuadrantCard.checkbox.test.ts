import type { Task } from "@/types/task";

jest.mock("@/components/ui/renderers/MarkdownRenderer", () => ({
	MarkdownRendererComponent: class {
		load() {}
		unload() {}
		render() {}
	},
}));
jest.mock("@/components/features/task/view/details", () => ({
	createTaskCheckbox: (status: string, _task: unknown, el: HTMLElement) => {
		const checkbox = document.createElement("input");
		checkbox.type = "checkbox";
		checkbox.dataset.task = status;
		checkbox.checked = status !== " ";
		el.appendChild(checkbox);
		return checkbox;
	},
}));

import { QuadrantCardComponent } from "@/components/features/quadrant/quadrant-card";

// Minimal stand-ins for the DOM helpers Obsidian adds to HTMLElement.
function installObsidianDomHelpers() {
	const proto = HTMLElement.prototype as any;
	const createEl = function (
		this: HTMLElement,
		tag: string,
		opts?: string | { cls?: string | string[]; text?: string; attr?: Record<string, string> },
		cb?: (el: HTMLElement) => void,
	) {
		const el = document.createElement(tag);
		if (typeof opts === "string") {
			el.className = opts;
		} else if (opts) {
			if (opts.cls) {
				el.className = Array.isArray(opts.cls)
					? opts.cls.join(" ")
					: opts.cls;
			}
			if (opts.text) el.textContent = opts.text;
			for (const [key, value] of Object.entries(opts.attr ?? {})) {
				el.setAttribute(key, value);
			}
		}
		this.appendChild(el);
		cb?.(el);
		return el;
	};
	proto.createEl = createEl;
	proto.createDiv = function (opts?: any, cb?: any) {
		return createEl.call(this, "div", opts, cb);
	};
	proto.createSpan = function (opts?: any, cb?: any) {
		return createEl.call(this, "span", opts, cb);
	};
	proto.empty = function () {
		this.innerHTML = "";
	};
	proto.addClass = function (...classes: string[]) {
		this.classList.add(...classes);
	};
}

function createTask(status: string, completed: boolean): Task {
	return {
		id: "tasks.md-L3",
		content: "Plan sprint",
		filePath: "tasks.md",
		line: 3,
		completed,
		status,
		originalMarkdown: `- [${status}] Plan sprint`,
		metadata: { tags: [], children: [] },
	} as unknown as Task;
}

function renderCard(task: Task) {
	const onTaskCompleted = jest.fn();
	const onTaskStatusUpdate = jest.fn().mockResolvedValue(undefined);
	// Must be connected: jsdom only fires "change" for connected checkboxes
	const containerEl = document.body.createDiv();
	const card = new QuadrantCardComponent(
		{} as any,
		{ settings: {} } as any,
		containerEl,
		task,
		{ onTaskCompleted, onTaskStatusUpdate },
	);
	card.load();
	const checkbox = containerEl.querySelector(
		"input[type=checkbox]",
	) as HTMLInputElement;
	return { checkbox, onTaskCompleted, onTaskStatusUpdate };
}

describe("QuadrantCardComponent checkbox", () => {
	beforeAll(installObsidianDomHelpers);
	afterEach(() => {
		document.body.innerHTML = "";
	});

	it("completes an open task through the Complete handler", () => {
		const task = createTask(" ", false);
		const { checkbox, onTaskCompleted, onTaskStatusUpdate } =
			renderCard(task);

		checkbox.click();

		expect(onTaskCompleted).toHaveBeenCalledTimes(1);
		expect(onTaskCompleted).toHaveBeenCalledWith(task);
		// No hardcoded "x" / " " marks are pushed as a raw status update
		expect(onTaskStatusUpdate).not.toHaveBeenCalled();
	});

	it("reopens a completed task through the Complete handler", () => {
		const task = createTask("x", true);
		const { checkbox, onTaskCompleted, onTaskStatusUpdate } =
			renderCard(task);

		checkbox.click();

		expect(onTaskCompleted).toHaveBeenCalledWith(task);
		expect(onTaskStatusUpdate).not.toHaveBeenCalled();
	});
});
