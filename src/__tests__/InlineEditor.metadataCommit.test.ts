/**
 * #567: typing in an inline metadata field must not commit the partial value
 * on a timer; the value is committed on Enter or when the input loses focus.
 */
jest.mock("obsidian", () => ({
	...jest.requireActual("obsidian"),
	Menu: class {},
}));
jest.mock("@/components/ui/inputs/AutoComplete", () => ({
	ProjectSuggest: class {},
	TagSuggest: class {},
	ContextSuggest: class {},
}));
jest.mock("@/components/ui/renderers/MarkdownRenderer", () => ({
	clearAllMarks: (text: string) => text,
}));
jest.mock("@/editor-extensions/core/markdown-editor", () => ({
	createEmbeddableMarkdownEditor: jest.fn(),
}));
jest.mock("@/utils/task/task-operations", () => ({
	getEffectiveProject: (task: any) => task.metadata.project,
	isProjectReadonly: () => false,
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));
jest.mock("@/components/features/on-completion/OnCompletionModal", () => ({
	OnCompletionModal: class {},
}));

import { InlineEditor } from "@/components/features/task/view/InlineEditor";

// Minimal Obsidian DOM helpers used by InlineEditor
function installDomHelpers() {
	const proto = HTMLElement.prototype as any;
	const create = function (
		this: HTMLElement | null,
		tag: string,
		o: any = {},
	): HTMLElement {
		const el = document.createElement(tag) as any;
		if (o.cls) el.className = o.cls;
		if (o.text) el.textContent = o.text;
		if (o.type) el.type = o.type;
		if (o.value !== undefined) el.value = o.value;
		if (o.placeholder) el.placeholder = o.placeholder;
		this?.appendChild(el);
		return el;
	};
	proto.createEl = function (tag: string, o?: any) {
		return create.call(this, tag, o);
	};
	proto.createDiv = function (o?: any) {
		return create.call(this, "div", o);
	};
	proto.empty = function () {
		this.innerHTML = "";
	};
	proto.addClass = function (...c: string[]) {
		this.classList.add(...c);
	};
	proto.removeClass = function (...c: string[]) {
		this.classList.remove(...c);
	};
	proto.toggleClass = function (c: string | string[], value: boolean) {
		for (const cls of Array.isArray(c) ? c : [c]) {
			this.classList.toggle(cls, value);
		}
	};
	(global as any).createDiv = (o?: any) => create.call(null, "div", o);
}

describe("InlineEditor metadata commit (#567)", () => {
	beforeAll(installDomHelpers);
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());

	async function flush() {
		for (let i = 0; i < 10; i++) await Promise.resolve();
	}

	function openProjectEditor() {
		// Project value of each save, captured when the save happens
		const savedProjects: Array<string | undefined> = [];
		const onTaskUpdate = jest.fn(async (_original: any, updated: any) => {
			savedProjects.push(updated.metadata.project);
		});
		const task: any = {
			id: "t1",
			content: "Task 1",
			metadata: { tags: [] },
		};
		const editor = new InlineEditor({} as any, {} as any, task, {
			onTaskUpdate,
		});
		editor.load();

		const targetEl = document.createElement("span");
		document.body.appendChild(targetEl);
		editor.showMetadataEditor(targetEl, "project");
		const input = targetEl.querySelector("input") as HTMLInputElement;
		return { onTaskUpdate, input, savedProjects };
	}

	function type(input: HTMLInputElement, value: string) {
		input.value = value;
		input.dispatchEvent(new Event("input"));
	}

	it("does not save a partial value while the user pauses typing", async () => {
		const { onTaskUpdate, input } = openProjectEditor();

		type(input, "app");
		jest.advanceTimersByTime(5000);
		await flush();

		expect(onTaskUpdate).not.toHaveBeenCalled();
	});

	it("saves the full value on Enter", async () => {
		const { input, savedProjects } = openProjectEditor();

		type(input, "app");
		jest.advanceTimersByTime(5000);
		await flush();
		type(input, "application");
		input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
		await flush();

		expect(savedProjects).toEqual(["application"]);
	});

	it("saves the full value when the input loses focus", async () => {
		const { input, savedProjects } = openProjectEditor();

		type(input, "application");
		input.dispatchEvent(new FocusEvent("blur"));
		await flush();

		expect(savedProjects).toEqual(["application"]);
	});
});
