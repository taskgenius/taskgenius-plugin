import { App, MetadataCache } from "obsidian";
import { WriteAPI } from "@/dataflow/api/WriteAPI";
import type { Task } from "@/types/task";

// Local-midnight timestamp, the same representation the parser uses for 📅/⏳/🛫
const localDate = (y: number, m: number, d: number) =>
	new Date(y, m - 1, d).getTime();

function createHarness(options: {
	content: string;
	metadata: Partial<Task["metadata"]>;
	settings?: any;
}) {
	let fileContent = options.content;
	const app = new App();
	(app as any).workspace = { trigger: jest.fn(), on: jest.fn() };
	const vault: any = {
		getAbstractFileByPath: (path: string) => ({ path }),
		getFileByPath: (path: string) => ({ path }),
		read: async () => fileContent,
		modify: async (_file: any, next: string) => {
			fileContent = next;
		},
	};
	const plugin: any = {
		settings: {
			preferMetadataFormat: "tasks",
			projectTagPrefix: { tasks: "project", dataview: "project" },
			contextTagPrefix: { tasks: "@", dataview: "context" },
			taskStatuses: {
				notStarted: " ",
				inProgress: ">|/",
				completed: "x|X",
				abandoned: "-",
			},
			autoDateManager: {
				manageCompletedDate: true,
				manageCancelledDate: true,
				manageStartDate: false,
			},
			...(options.settings || {}),
		},
	};
	const task = {
		id: "task-1",
		content: "Task",
		filePath: "Recurring.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: options.content.split("\n")[0],
		metadata: { ...options.metadata },
	} as Task;
	const writeAPI = new WriteAPI(
		app as any,
		vault,
		new MetadataCache() as any,
		plugin,
		async () => task,
	);
	return {
		writeAPI,
		task,
		get lines() {
			return fileContent.split("\n");
		},
	};
}

describe("Recurring task next occurrence shifts every date field (#521)", () => {
	beforeEach(() => {
		// Friday 2026-11-27, 10:00 local time
		jest.useFakeTimers({
			now: new Date(2026, 10, 27, 10, 0, 0),
			doNotFake: ["nextTick", "queueMicrotask", "setImmediate"],
		});
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("moves the start date together with the due date", async () => {
		const h = createHarness({
			content: "- [ ] Task 🔁 every week 🛫 2026-11-25 📅 2026-11-27",
			metadata: {
				recurrence: "every week",
				startDate: localDate(2026, 11, 25),
				dueDate: localDate(2026, 11, 27),
			},
		});

		const result = await h.writeAPI.updateTaskStatus({
			taskId: "task-1",
			completed: true,
		});

		expect(result.success).toBe(true);
		expect(h.lines[1]).toBe(
			"- [ ] Task 🔁 every week 🛫 2026-12-02 📅 2026-12-04",
		);
	});

	it("moves start and due together with the scheduled date when it is the base", async () => {
		const h = createHarness({
			content:
				"- [ ] Task 🔁 every 2 weeks 🛫 2026-11-23 ⏳ 2026-11-25 📅 2026-11-27",
			metadata: {
				recurrence: "every 2 weeks",
				startDate: localDate(2026, 11, 23),
				scheduledDate: localDate(2026, 11, 25),
				dueDate: localDate(2026, 11, 27),
			},
			settings: { recurrenceDateBase: "scheduled" },
		});

		await h.writeAPI.updateTaskStatus({ taskId: "task-1", completed: true });

		expect(h.lines[1]).toBe(
			"- [ ] Task 🔁 every 2 weeks 🛫 2026-12-07 ⏳ 2026-12-09 📅 2026-12-11",
		);
	});

	it("keeps the spacing between dates when the base is the current date", async () => {
		const h = createHarness({
			content:
				"- [ ] Task 🔁 every week 🛫 2026-11-16 ⏳ 2026-11-18 📅 2026-11-20",
			metadata: {
				recurrence: "every week",
				startDate: localDate(2026, 11, 16),
				scheduledDate: localDate(2026, 11, 18),
				dueDate: localDate(2026, 11, 20),
			},
			settings: { recurrenceDateBase: "current" },
		});

		await h.writeAPI.updateTaskStatus({ taskId: "task-1", completed: true });

		// due = today + 1 week; start/scheduled keep their 4/2 day lead
		expect(h.lines[1]).toBe(
			"- [ ] Task 🔁 every week 🛫 2026-11-30 ⏳ 2026-12-02 📅 2026-12-04",
		);
	});

	it("shifts the start date when completing through updateTask (editor path)", async () => {
		const h = createHarness({
			content: "- [ ] Task 🔁 every day 🛫 2026-11-26 📅 2026-11-27",
			metadata: {
				recurrence: "every day",
				startDate: localDate(2026, 11, 26),
				dueDate: localDate(2026, 11, 27),
			},
		});

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: {
				completed: true,
				status: "x",
				metadata: { completedDate: Date.now() } as any,
			},
		});

		expect(h.lines[1]).toBe(
			"- [ ] Task 🔁 every day 🛫 2026-11-27 📅 2026-11-28",
		);
	});

	it("returns the next base date as a local calendar date", () => {
		const h = createHarness({
			content: "- [ ] Task 🔁 every week 📅 2026-11-27",
			metadata: {
				recurrence: "every week",
				dueDate: localDate(2026, 11, 27),
			},
		});

		// A non-midnight timestamp would be written back with a time component
		expect((h.writeAPI as any).calculateNextDueDate(h.task)).toBe(
			localDate(2026, 12, 4),
		);
	});
});
