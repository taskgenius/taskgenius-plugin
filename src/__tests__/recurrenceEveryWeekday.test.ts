import { App, MetadataCache } from "obsidian";
import { WriteAPI } from "@/dataflow/api/WriteAPI";
import type { Task } from "@/types/task";

// Local-midnight timestamp, the same representation the parser uses for 📅/⏳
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
		content: "Catch up on code reviews",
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
		get lines() {
			return fileContent.split("\n");
		},
	};
}

async function completeScheduled(
	scheduled: [number, number, number],
	recurrence = "every weekday",
) {
	const [y, m, d] = scheduled;
	const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
	const h = createHarness({
		content: `- [ ] Catch up on code reviews 🔁 ${recurrence} ⏳ ${iso}`,
		metadata: { recurrence, scheduledDate: localDate(y, m, d) },
		settings: { recurrenceDateBase: "scheduled" },
	});
	const result = await h.writeAPI.updateTaskStatus({
		taskId: "task-1",
		completed: true,
	});
	expect(result.success).toBe(true);
	return h.lines[1];
}

describe("'every weekday' recurrence skips weekends (#242)", () => {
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

	it("moves a Friday task to Monday", async () => {
		expect(await completeScheduled([2026, 11, 27])).toBe(
			"- [ ] Catch up on code reviews 🔁 every weekday ⏳ 2026-11-30",
		);
	});

	it("moves a Monday task to Tuesday", async () => {
		expect(await completeScheduled([2026, 11, 30])).toBe(
			"- [ ] Catch up on code reviews 🔁 every weekday ⏳ 2026-12-01",
		);
	});

	it("moves a weekend task to the following Monday", async () => {
		expect(await completeScheduled([2026, 11, 28])).toBe(
			"- [ ] Catch up on code reviews 🔁 every weekday ⏳ 2026-11-30",
		);
	});

	it("catches an overdue task up to the next weekday after today", async () => {
		expect(await completeScheduled([2026, 11, 23])).toBe(
			"- [ ] Catch up on code reviews 🔁 every weekday ⏳ 2026-11-30",
		);
	});

	it("still treats 'every day' as calendar days", async () => {
		expect(await completeScheduled([2026, 11, 27], "every day")).toBe(
			"- [ ] Catch up on code reviews 🔁 every day ⏳ 2026-11-28",
		);
	});
});
