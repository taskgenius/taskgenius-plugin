import type { Task } from "@/types/task";

class MockMenuItem {
	title = "";
	labels: string[] = [];
	submenu?: MockMenu;
	clickHandler?: () => unknown;
	titleEl = {
		createEl: (_tag: string, opts?: { text?: string }) => {
			if (opts?.text) this.labels.push(opts.text);
		},
		createSpan: (opts?: { text?: string }) => {
			if (opts?.text) this.labels.push(opts.text);
		},
	};

	setTitle(title: string) {
		this.title = title;
		return this;
	}
	setIcon() {
		return this;
	}
	setDisabled() {
		return this;
	}
	setChecked() {
		return this;
	}
	onClick(handler: () => unknown) {
		this.clickHandler = handler;
		return this;
	}
	setSubmenu() {
		this.submenu = new MockMenu();
		return this.submenu;
	}
}

class MockMenu {
	static instances: MockMenu[] = [];
	items: MockMenuItem[] = [];

	constructor() {
		MockMenu.instances.push(this);
	}
	addItem(cb: (item: MockMenuItem) => void) {
		const item = new MockMenuItem();
		cb(item);
		this.items.push(item);
		return this;
	}
	addSeparator() {
		return this;
	}
	showAtMouseEvent() {}
}

jest.mock("obsidian", () => ({
	...jest.requireActual("obsidian"),
	Menu: MockMenu,
}));
jest.mock(
	"@/components/features/quick-capture/modals/QuickCaptureModalWithSwitch",
	() => ({ QuickCaptureModal: jest.fn() }),
);
jest.mock("@/components/ui/modals/ConfirmModal", () => ({
	ConfirmModal: jest.fn(),
}));
jest.mock("@/components/features/task/view/details", () => ({
	createTaskCheckbox: jest.fn(),
}));
jest.mock("@/components/ui/date-picker/DatePickerModal", () => ({
	DatePickerModal: jest.fn(),
}));
jest.mock("@/components/ui/modals/TextPromptModal", () => ({
	TextPromptModal: jest.fn(),
}));

import { FluentActionHandlers } from "@/components/features/fluent/managers/FluentActionHandlers";

const taskStatuses = {
	completed: "x|X",
	inProgress: ">|/",
	abandoned: "-",
	planned: "?",
	notStarted: " ",
};

const defaultCycle = {
	id: "default-cycle",
	name: "Default Cycle",
	priority: 0,
	cycle: ["Not Started", "In Progress", "Completed", "Abandoned", "Planned"],
	marks: {
		"Not Started": " ",
		"In Progress": "/",
		Completed: "x",
		Abandoned: "-",
		Planned: "?",
	},
	enabled: true,
};

function createTask(): Task {
	return {
		id: "tasks.md-L1",
		content: "Write report",
		filePath: "tasks.md",
		line: 1,
		completed: false,
		status: " ",
		originalMarkdown: "- [ ] Write report",
		metadata: {
			tags: [],
			children: [],
		},
	} as unknown as Task;
}

function createHandlers(statusCycles: unknown[]) {
	const updateTask = jest.fn().mockResolvedValue({ success: true });
	const plugin = {
		settings: {
			taskStatuses,
			taskStatusMarks: defaultCycle.marks,
			statusCycles,
			taskTimer: { enabled: false },
		},
		writeAPI: { updateTask },
	};
	const handlers = new FluentActionHandlers(
		{} as any,
		plugin as any,
		() => "default",
		() => false,
	);
	return { handlers, updateTask };
}

function openSwitchStatusMenu(handlers: FluentActionHandlers, task: Task) {
	MockMenu.instances = [];
	handlers.handleTaskContextMenu({} as MouseEvent, task);
	const switchItem = MockMenu.instances[0].items.find(
		(item) => item.submenu !== undefined,
	);
	if (!switchItem?.submenu) throw new Error("Switch status menu missing");
	return switchItem.submenu.items;
}

describe("FluentActionHandlers Switch status menu", () => {
	it("writes the chosen status from the multi-cycle 'choose any' list", async () => {
		const { handlers, updateTask } = createHandlers([defaultCycle]);
		const task = createTask();
		const items = openSwitchStatusMenu(handlers, task);

		const inProgress = items.find((item) =>
			item.labels.includes("In Progress"),
		);
		await inProgress!.clickHandler!();

		expect(updateTask).toHaveBeenCalledTimes(1);
		expect(updateTask).toHaveBeenCalledWith({
			taskId: task.id,
			updates: expect.objectContaining({ status: "/" }),
		});
	});

	it("writes the next status from the multi-cycle 'cycle to next' entry", async () => {
		const { handlers, updateTask } = createHandlers([defaultCycle]);
		const task = createTask();
		const items = openSwitchStatusMenu(handlers, task);

		const cycleNext = items.find((item) =>
			item.labels.some((label) => label.includes("→ In Progress")),
		);
		await cycleNext!.clickHandler!();

		expect(updateTask).toHaveBeenCalledWith({
			taskId: task.id,
			updates: expect.objectContaining({ status: "/" }),
		});
	});

	it("marks the task completed without mutating the original task", async () => {
		const { handlers, updateTask } = createHandlers([defaultCycle]);
		const task = createTask();
		const items = openSwitchStatusMenu(handlers, task);

		const completed = items.find((item) =>
			item.labels.includes("Completed"),
		);
		await completed!.clickHandler!();

		const { updates } = updateTask.mock.calls[0][0];
		expect(updates.status).toBe("x");
		expect(updates.completed).toBe(true);
		expect(typeof updates.metadata.completedDate).toBe("number");
		expect(task.status).toBe(" ");
		expect(task.metadata.completedDate).toBeUndefined();
	});

	it("writes the chosen status in legacy single-cycle mode", async () => {
		const { handlers, updateTask } = createHandlers([]);
		const task = createTask();
		const items = openSwitchStatusMenu(handlers, task);

		const abandoned = items.find((item) =>
			item.labels.includes("Abandoned"),
		);
		await abandoned!.clickHandler!();

		expect(updateTask).toHaveBeenCalledWith({
			taskId: task.id,
			updates: expect.objectContaining({ status: "-" }),
		});
		expect(task.metadata.completedDate).toBeUndefined();
	});
});
