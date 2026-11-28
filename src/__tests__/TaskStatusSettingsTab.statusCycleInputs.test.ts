/**
 * Regression test for #586: the status name / mark text boxes in the
 * status cycle editor could not be focused, because the Sortable instance
 * for status reordering filtered `.setting-item` (which wraps every input)
 * and cancelled the pointer/mouse down event on it.
 */

jest.mock("@/translations/helper", () => ({
	t: (key: string) => key,
}));

jest.mock("@/utils", () => ({
	getTasksAPI: () => null,
}));

jest.mock("@/components/ui/modals/ListConfigModal", () => ({
	ListConfigModal: class {},
}));

// Use the real Sortable; only bridge its CommonJS export to the default
// import used by the settings tab.
jest.mock("sortablejs", () => ({
	__esModule: true,
	default: jest.requireActual("sortablejs"),
}));

jest.mock("obsidian", () => {
	const actual = jest.requireActual("../__mocks__/obsidian");

	const chain = (extra: Record<string, unknown> = {}) => {
		const component: any = { ...extra };
		for (const method of [
			"setValue",
			"setPlaceholder",
			"setTooltip",
			"setButtonText",
			"setCta",
			"setIcon",
			"setDisabled",
			"setWarning",
			"setClass",
			"addOption",
			"addOptions",
		]) {
			component[method] = () => component;
		}
		component.onChange = () => component;
		component.onClick = () => component;
		return component;
	};

	class Setting {
		settingEl: HTMLElement;
		controlEl: HTMLElement;

		constructor(containerEl: HTMLElement) {
			this.settingEl = document.createElement("div");
			this.settingEl.className = "setting-item";
			this.controlEl = document.createElement("div");
			this.controlEl.className = "setting-item-control";
			this.settingEl.appendChild(this.controlEl);
			containerEl.appendChild(this.settingEl);
		}

		setName() {
			return this;
		}
		setDesc() {
			return this;
		}
		setHeading() {
			return this;
		}
		addText(cb: (text: any) => void) {
			const inputEl = document.createElement("input");
			inputEl.type = "text";
			this.controlEl.appendChild(inputEl);
			const text = chain({ inputEl });
			text.setValue = (value: string) => {
				inputEl.value = value;
				return text;
			};
			text.onChange = (fn: (value: string) => void) => {
				inputEl.addEventListener("input", () => fn(inputEl.value));
				return text;
			};
			cb(text);
			return this;
		}
		addToggle(cb: (toggle: any) => void) {
			cb(chain());
			return this;
		}
		addDropdown(cb: (dropdown: any) => void) {
			cb(chain({ selectEl: document.createElement("select") }));
			return this;
		}
		addButton(cb: (button: any) => void) {
			cb(chain({ buttonEl: document.createElement("button") }));
			return this;
		}
		addExtraButton(cb: (button: any) => void) {
			const extraSettingsEl = document.createElement("div");
			extraSettingsEl.className = "extra-setting-button";
			this.controlEl.appendChild(extraSettingsEl);
			const button = chain({ extraSettingsEl });
			button.onClick = (fn: () => void) => {
				extraSettingsEl.addEventListener("click", fn);
				return button;
			};
			cb(button);
			return this;
		}
	}

	return { ...actual, Setting };
});

import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import { renderTaskStatusSettingsTab } from "@/components/features/settings/tabs/TaskStatusSettingsTab";

function installObsidianDomHelpers() {
	function createEl(
		this: Node,
		tag: string,
		options?: any,
		callback?: (el: HTMLElement) => void,
	) {
		const el = document.createElement(tag);
		const o = typeof options === "string" ? { cls: options } : options;
		if (o?.cls) el.className = Array.isArray(o.cls) ? o.cls.join(" ") : o.cls;
		if (o?.text !== undefined) el.textContent = String(o.text);
		if (o?.href) el.setAttribute("href", o.href);
		if (o?.attr) {
			for (const [key, value] of Object.entries(o.attr)) {
				el.setAttribute(key, String(value));
			}
		}
		this.appendChild(el);
		callback?.(el);
		return el;
	}

	for (const proto of [
		HTMLElement.prototype,
		DocumentFragment.prototype,
	] as any[]) {
		proto.createEl = createEl;
		proto.createDiv = function (options?: any, callback?: any) {
			return createEl.call(this, "div", options, callback);
		};
		proto.createSpan = function (options?: any, callback?: any) {
			return createEl.call(this, "span", options, callback);
		};
		proto.appendText = function (text: string) {
			this.appendChild(document.createTextNode(text));
		};
	}

	const el = HTMLElement.prototype as any;
	el.empty = function () {
		while (this.firstChild) this.removeChild(this.firstChild);
	};
	el.setText = function (text: string) {
		this.textContent = text;
	};
	el.addClass = function (...classes: string[]) {
		this.classList.add(...classes);
	};
	el.removeClass = function (...classes: string[]) {
		this.classList.remove(...classes);
	};
	el.toggleClass = function (cls: string, value?: boolean) {
		this.classList.toggle(cls, value);
	};

	(globalThis as any).createFragment = (
		callback?: (frag: DocumentFragment) => void,
	) => {
		const frag = document.createDocumentFragment();
		callback?.(frag);
		return frag;
	};
}

describe("Task status settings - status cycle editor (#586)", () => {
	let containerEl: HTMLElement;
	let settings: any;

	beforeAll(() => {
		installObsidianDomHelpers();
	});

	beforeEach(() => {
		settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
		settings.enableCycleCompleteStatus = true;
		settings.statusCycles = [
			{
				id: "cycle-1",
				name: "Default",
				priority: 0,
				cycle: ["TODO", "DONE"],
				marks: { TODO: " ", DONE: "x" },
				enabled: true,
			},
		];

		containerEl = document.createElement("div");
		document.body.appendChild(containerEl);

		renderTaskStatusSettingsTab(
			{
				plugin: { settings },
				app: {},
				applySettingsUpdate: jest.fn(),
				display: jest.fn(),
			} as any,
			containerEl,
		);
	});

	afterEach(() => {
		containerEl.remove();
	});

	function getStatusRowInputs() {
		const rows = Array.from(
			containerEl.querySelectorAll<HTMLElement>(
				".status-list-container .status-row",
			),
		);
		expect(rows).toHaveLength(2);
		return rows.map((row) => {
			const [nameInput, markInput] = Array.from(
				row.querySelectorAll<HTMLInputElement>("input"),
			);
			const removeButton = row.querySelector<HTMLElement>(
				".extra-setting-button",
			)!;
			return { nameInput, markInput, removeButton };
		});
	}

	function rename(input: HTMLInputElement, value: string) {
		input.value = value;
		input.dispatchEvent(new Event("input"));
	}

	function pressDown(target: HTMLElement): MouseEvent {
		const event = new MouseEvent("mousedown", {
			bubbles: true,
			cancelable: true,
			button: 0,
		});
		target.dispatchEvent(event);
		return event;
	}

	it("does not cancel the press on the status name and mark inputs", () => {
		const [first, second] = getStatusRowInputs();

		// A cancelled mousedown/pointerdown prevents the input from taking
		// focus in Obsidian (Chromium), which made the boxes uneditable.
		expect(pressDown(first.nameInput).defaultPrevented).toBe(false);
		expect(pressDown(first.markInput).defaultPrevented).toBe(false);
		expect(pressDown(second.nameInput).defaultPrevented).toBe(false);
		expect(pressDown(second.markInput).defaultPrevented).toBe(false);
	});

	it("writes the mark under the current status name after a rename", () => {
		const [first] = getStatusRowInputs();
		const cycle = settings.statusCycles[0];

		rename(first.nameInput, "BACKLOG");
		rename(first.markInput, "b");

		expect(cycle.cycle).toEqual(["BACKLOG", "DONE"]);
		expect(cycle.marks).toEqual({ BACKLOG: "b", DONE: "x" });
	});

	it("removes the mark of the current status name after a rename", () => {
		jest.useFakeTimers();
		try {
			const [first] = getStatusRowInputs();
			const cycle = settings.statusCycles[0];

			rename(first.nameInput, "BACKLOG");
			first.removeButton.click();

			expect(cycle.cycle).toEqual(["DONE"]);
			expect(cycle.marks).toEqual({ DONE: "x" });
		} finally {
			jest.useRealTimers();
		}
	});
});
