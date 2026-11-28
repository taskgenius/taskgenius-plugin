import { App, MetadataCache } from "obsidian";
import { MarkdownTaskParser } from "../dataflow/core/ConfigurableTaskParser";
import { getConfig } from "../common/task-parser-config";
import { DEFAULT_SETTINGS } from "../common/setting-definition";
import { determineDateOperations } from "../editor-extensions/date-time/date-manager";
import { WriteAPI } from "@/dataflow/api/WriteAPI";
import type { Task } from "@/types/task";
import { createMockPlugin } from "./mockUtils";
import type TaskProgressBarPlugin from "../index";

/**
 * Issue #380: the auto date manager wrote start dates as `🚀 date` while the
 * parser, the task views and the Tasks plugin use `🛫 date`, so the inserted
 * date was not recognised as a start date and could be added twice.
 */

const JAN_1 = new Date(2025, 0, 1).getTime();
const JAN_15 = new Date(2025, 0, 15).getTime();

function autoDatePlugin(
	startDateMarker: string,
	preferMetadataFormat: "tasks" | "dataview" = "tasks",
): TaskProgressBarPlugin {
	return {
		settings: {
			autoDateManager: {
				enabled: true,
				manageStartDate: true,
				manageCompletedDate: true,
				manageCancelledDate: true,
				startDateFormat: "YYYY-MM-DD",
				completedDateFormat: "YYYY-MM-DD",
				cancelledDateFormat: "YYYY-MM-DD",
				startDateMarker,
				completedDateMarker: "✅",
				cancelledDateMarker: "❌",
			},
			preferMetadataFormat,
			taskStatuses: {
				completed: "x|X",
				inProgress: ">|/",
				abandoned: "-",
				planned: "?",
				notStarted: " ",
			},
		},
	} as unknown as TaskProgressBarPlugin;
}

function createWriteHarness(content: string, task: Partial<Task>) {
	let fileContent = content;
	const app = new App();
	(app as any).workspace = {
		...(app as any).workspace,
		trigger: jest.fn(),
		on: jest.fn(() => ({ unload: () => {} })),
	};
	const fakeVault: any = {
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
				manageStartDate: true,
			},
		},
	};
	const fullTask = {
		id: "task-1",
		content: "Task",
		filePath: "Start.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: content,
		metadata: {},
		...task,
	} as Task;
	const writeAPI = new WriteAPI(
		app as any,
		fakeVault,
		new MetadataCache() as any,
		plugin,
		async () => fullTask,
	);
	return {
		writeAPI,
		get fileContent() {
			return fileContent;
		},
	};
}

describe("start date markers (#380)", () => {
	describe("parser", () => {
		const parser = new MarkdownTaskParser(
			getConfig("tasks", createMockPlugin({ ...DEFAULT_SETTINGS })),
		);

		it("reads a 🚀 date as the start date", () => {
			const [task] = parser.parseLegacy(
				"- [/] Task A 🚀 2025-01-01 📅 2025-02-01",
				"t.md",
			);

			expect(task.metadata.startDate).toBe(JAN_1);
			expect(task.metadata.dueDate).toBe(new Date(2025, 1, 1).getTime());
			expect(task.content).toBe("Task A");
		});

		it("keeps a decorative 🚀 that is not followed by a date as text", () => {
			const [task] = parser.parseLegacy("- [ ] Launch 🚀 the app", "t.md");

			expect(task.metadata.startDate).toBeUndefined();
			expect(task.content).toBe("Launch 🚀 the app");
		});
	});

	describe("auto date manager", () => {
		it("writes 🛫 start dates by default", () => {
			expect(DEFAULT_SETTINGS.autoDateManager.startDateMarker).toBe("🛫");
		});

		it("does not add a start date when a 🛫 start date already exists", () => {
			const ops = determineDateOperations(
				" ",
				"/",
				autoDatePlugin("🚀"),
				"- [/] Task A 🛫 2025-01-01",
			);

			expect(ops).not.toContainEqual(
				expect.objectContaining({ type: "add", dateType: "start" }),
			);
		});

		it("does not add a start date when a legacy 🚀 start date already exists", () => {
			const ops = determineDateOperations(
				" ",
				"/",
				autoDatePlugin("🛫"),
				"- [/] Task A 🚀 2025-01-01",
			);

			expect(ops).not.toContainEqual(
				expect.objectContaining({ type: "add", dateType: "start" }),
			);
		});

		it("still adds a start date when none exists", () => {
			const ops = determineDateOperations(
				" ",
				"/",
				autoDatePlugin("🛫"),
				"- [/] Launch 🚀 the app",
			);

			expect(ops).toContainEqual(
				expect.objectContaining({ type: "add", dateType: "start" }),
			);
		});

		it("recognises the dataview completion field it writes", () => {
			const ops = determineDateOperations(
				"-",
				"x",
				autoDatePlugin("🛫", "dataview"),
				"- [x] Task A [completion:: 2025-01-01]",
			);

			expect(ops).not.toContainEqual(
				expect.objectContaining({ type: "add", dateType: "completed" }),
			);
		});
	});

	describe("WriteAPI", () => {
		it("rewrites a 🚀 start date instead of adding a second start date", async () => {
			const h = createWriteHarness("- [/] Task 🚀 2025-01-01", {
				status: "/",
				metadata: { startDate: JAN_1 } as any,
			});

			await h.writeAPI.updateTask({
				taskId: "task-1",
				updates: { metadata: { dueDate: JAN_15 } as any },
			});

			expect(h.fileContent).toBe("- [/] Task 🛫 2025-01-01 📅 2025-01-15");
		});

		it("keeps a 🚀 start date when the content is edited", async () => {
			const h = createWriteHarness("- [/] Task 🚀 2025-01-01", {
				status: "/",
				metadata: { startDate: JAN_1 } as any,
			});

			await h.writeAPI.updateTask({
				taskId: "task-1",
				updates: { content: "Task B" },
			});

			expect(h.fileContent).toBe("- [/] Task B 🚀 2025-01-01");
		});

		it("keeps a decorative 🚀 in the task text", async () => {
			const h = createWriteHarness("- [ ] Launch 🚀 the app", {
				content: "Launch 🚀 the app",
			});

			await h.writeAPI.updateTask({
				taskId: "task-1",
				updates: { metadata: { dueDate: JAN_15 } as any },
			});

			expect(h.fileContent).toBe("- [ ] Launch 🚀 the app 📅 2025-01-15");
		});
	});
});
