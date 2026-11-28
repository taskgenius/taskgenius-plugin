import type { Task } from "@/types/task";

jest.mock("obsidian", () => ({
	...jest.requireActual("obsidian"),
	ExtraButtonComponent: class {
		extraSettingsEl: HTMLElement | null = null;
		setIcon() {
			return this;
		}
		onClick() {
			return this;
		}
	},
	Menu: class {},
}));
jest.mock("@/components/features/task/view/details", () => ({
	getStatusText: (status: string) => status,
	createTaskCheckbox: (status: string, _task: unknown, el: HTMLElement) => {
		const checkbox = document.createElement("input");
		checkbox.type = "checkbox";
		checkbox.dataset.task = status;
		el.appendChild(checkbox);
		return checkbox;
	},
}));

import { StatusComponent } from "@/components/ui/feedback/StatusIndicator";
import { getStatusMarkForCategory } from "@/utils/status-cycle-resolver";

const taskStatuses = {
	completed: "x|X",
	inProgress: ">|/",
	abandoned: "-",
	planned: "?",
	notStarted: " ",
};

const defaultMarks = {
	"Not Started": " ",
	"In Progress": "/",
	Completed: "x",
	Abandoned: "-",
	Planned: "?",
};

function createSettings(overrides: Record<string, unknown> = {}) {
	return {
		taskStatuses,
		taskStatusMarks: defaultMarks,
		statusCycles: [
			{
				id: "default-cycle",
				name: "Default Cycle",
				priority: 0,
				cycle: Object.keys(defaultMarks),
				marks: defaultMarks,
				enabled: true,
			},
		],
		enableTaskGeniusIcons: false,
		...overrides,
	} as any;
}

// Minimal stand-ins for the DOM helpers Obsidian adds to HTMLElement.
function installObsidianDomHelpers() {
	const proto = HTMLElement.prototype as any;
	const createEl = function (
		this: HTMLElement,
		tag: string,
		opts?: { cls?: string; text?: string; attr?: Record<string, string> },
		cb?: (el: HTMLElement) => void,
	) {
		const el = document.createElement(tag);
		if (opts?.cls) el.className = opts.cls;
		if (opts?.text) el.textContent = opts.text;
		for (const [key, value] of Object.entries(opts?.attr ?? {})) {
			el.setAttribute(key, value);
		}
		this.appendChild(el);
		cb?.(el);
		return el;
	};
	proto.createEl = createEl;
	proto.createDiv = function (opts?: any, cb?: any) {
		return createEl.call(this, "div", opts, cb);
	};
	proto.addClass = function (...classes: string[]) {
		this.classList.add(...classes);
	};
	proto.removeClass = function (...classes: string[]) {
		this.classList.remove(...classes);
	};
}

function renderSelector(
	task: Partial<Task>,
	params: ConstructorParameters<typeof StatusComponent>[3],
) {
	const containerEl = document.createElement("div");
	const component = new StatusComponent(
		{ settings: createSettings() } as any,
		containerEl,
		task as Task,
		params,
	);
	component.onload();
	return (category: string) => {
		const option = containerEl.querySelector(
			`.status-option[aria-label="${category}"] input`,
		) as HTMLInputElement;
		option.click();
	};
}

describe("getStatusMarkForCategory", () => {
	it("uses the status cycle mark that belongs to the category", () => {
		const settings = createSettings();

		expect(getStatusMarkForCategory(settings, "inProgress")).toBe("/");
		expect(getStatusMarkForCategory(settings, "completed")).toBe("x");
		expect(getStatusMarkForCategory(settings, "abandoned")).toBe("-");
		expect(getStatusMarkForCategory(settings, "planned")).toBe("?");
		expect(getStatusMarkForCategory(settings, "notStarted")).toBe(" ");
	});

	it("follows a cycle that maps In Progress to another mark of the group", () => {
		const marks = { ...defaultMarks, "In Progress": ">" };
		const settings = createSettings({
			statusCycles: [
				{
					id: "c",
					name: "C",
					priority: 0,
					cycle: Object.keys(marks),
					marks,
					enabled: true,
				},
			],
		});

		expect(getStatusMarkForCategory(settings, "inProgress")).toBe(">");
	});

	it("uses taskStatusMarks when no status cycle is enabled", () => {
		const settings = createSettings({
			statusCycles: [],
			taskStatusMarks: { ...defaultMarks, Completed: "X" },
		});

		expect(getStatusMarkForCategory(settings, "completed")).toBe("X");
		expect(getStatusMarkForCategory(settings, "inProgress")).toBe("/");
	});

	it("falls back to the first mark of the group when no status uses it", () => {
		const settings = createSettings({
			taskStatuses: { ...taskStatuses, planned: "!|?" },
			statusCycles: [],
			taskStatusMarks: { Todo: " ", Done: "x" },
		});

		expect(getStatusMarkForCategory(settings, "planned")).toBe("!");
	});
});

describe("StatusComponent status options", () => {
	beforeAll(installObsidianDomHelpers);

	it("sets In Progress with the same mark as the Switch status menu", () => {
		const onTaskUpdate = jest.fn().mockResolvedValue(undefined);
		const task = {
			id: "t1",
			status: " ",
			completed: false,
			metadata: { tags: [], children: [] },
		} as unknown as Task;
		const select = renderSelector(task, { onTaskUpdate });

		select("inProgress");

		expect(onTaskUpdate).toHaveBeenCalledWith(
			task,
			expect.objectContaining({ status: "/" }),
		);
	});

	it("lets Quick Capture select Completed for a task without metadata", () => {
		const onTaskStatusSelected = jest.fn();
		const select = renderSelector(
			{ status: " " },
			{ type: "quick-capture", onTaskStatusSelected },
		);

		select("inProgress");
		select("completed");

		expect(onTaskStatusSelected.mock.calls).toEqual([["/"], ["x"]]);
	});
});
