import { App, MetadataCache } from "obsidian";
import { WriteAPI } from "@/dataflow/api/WriteAPI";
import type { Task } from "@/types/task";
import {
	detectBlockReference,
	splitTrailingBlockReference,
} from "@/utils/task/block-reference";

/**
 * A task line ending with a block reference (^id) is embedded/linked elsewhere.
 * Every WriteAPI path that writes metadata must keep the ^id as the last token
 * of the line (issues #247, #533).
 */
function createHarness(content: string, task: Partial<Task> = {}) {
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
		filePath: "BlockRef.md",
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

const JAN_15 = new Date(2025, 0, 15).getTime();

describe("block reference helper", () => {
	it("detects a block reference with surrounding whitespace", () => {
		expect(splitTrailingBlockReference("- [ ] Task ^task_1-a  ")).toEqual({
			body: "- [ ] Task",
			suffix: " ^task_1-a  ",
		});
	});

	it("only matches a block reference at the end of the line", () => {
		expect(detectBlockReference("- [ ] Task ^abc and more")).toBeNull();
		expect(splitTrailingBlockReference("- [ ] Task")).toEqual({
			body: "- [ ] Task",
			suffix: "",
		});
	});
});

describe("WriteAPI keeps a trailing block reference last", () => {
	it("calendar drag adds the due date before the block reference (#247)", async () => {
		const h = createHarness("- [ ] Task ^abc", { content: "Task ^abc" });

		const result = await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { metadata: { dueDate: JAN_15 } as any },
		});

		expect(result.success).toBe(true);
		expect(h.fileContent).toBe("- [ ] Task 📅 2025-01-15 ^abc");
	});

	it("calendar drag on a task with metadata keeps the block reference (#533)", async () => {
		const h = createHarness("- [ ] Task 📅 2025-01-01 ^abc", {
			metadata: { dueDate: new Date(2025, 0, 1).getTime() } as any,
		});

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { metadata: { dueDate: JAN_15 } as any },
		});

		expect(h.fileContent).toBe("- [ ] Task 📅 2025-01-15 ^abc");
	});

	it("completion-date-only update inserts before the block reference", async () => {
		const h = createHarness("- [x] Task ^abc", {
			content: "Task ^abc",
			status: "x",
			completed: true,
		});

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { metadata: { completedDate: JAN_15 } as any },
		});

		expect(h.fileContent).toMatch(/^- \[x\] Task ✅ \d{4}-\d{2}-\d{2} \^abc$/);
	});

	it("status change dates go before a block reference with trailing whitespace", async () => {
		const h = createHarness("- [ ] Task ^task_1 ", { content: "Task ^task_1" });

		await h.writeAPI.updateTaskStatus({ taskId: "task-1", status: "x" });

		expect(h.fileContent).toMatch(
			/^- \[x\] Task ✅ \d{4}-\d{2}-\d{2} \^task_1 $/,
		);
	});

	it("content edit keeps trailing metadata and puts the block reference last", async () => {
		// The parser leaves the block id in the content when tags precede it
		const h = createHarness("- [ ] Task 📅 2025-01-01 #tag ^abc", {
			content: "Task  ^abc",
		});

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { content: "Task B  ^abc" },
		});

		expect(h.fileContent).toBe("- [ ] Task B 📅 2025-01-01 #tag ^abc");
	});

	it("content edit keeps a block reference that is not part of the content", async () => {
		const h = createHarness("- [ ] Task 📅 2025-01-01 ^abc", {
			content: "Task",
		});

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { content: "Task B" },
		});

		expect(h.fileContent).toBe("- [ ] Task B 📅 2025-01-01 ^abc");
	});

	it("content edit that removes a visible block reference removes it", async () => {
		const h = createHarness("- [ ] Task ^abc", { content: "Task ^abc" });

		await h.writeAPI.updateTask({
			taskId: "task-1",
			updates: { content: "Task B" },
		});

		expect(h.fileContent).toBe("- [ ] Task B");
	});
});
