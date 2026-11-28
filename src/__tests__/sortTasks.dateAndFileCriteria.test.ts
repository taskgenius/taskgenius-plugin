/**
 * Sort criteria offered in the view and settings sort pickers:
 * completion date (#229), file path (#410) and task created date (#426).
 */
import { sortTasks, sortTasksInDocument } from "../commands/sortTaskCommands";
import { SortCriterion } from "../common/setting-definition";
import { Task } from "../types/task";
import { createMockEditorView, createMockPlugin } from "./mockUtils";

const day = (iso: string) => new Date(`${iso}T00:00:00`).getTime();

function makeTask(
	id: string,
	filePath: string,
	line: number,
	metadata: Partial<Task["metadata"]> = {},
	completed = false,
): Task {
	return {
		id,
		content: id,
		filePath,
		line,
		completed,
		status: completed ? "x" : " ",
		originalMarkdown: `- [${completed ? "x" : " "}] ${id}`,
		metadata: { tags: [], children: [], ...metadata },
	} as Task;
}

const ids = (tasks: Task[]) => tasks.map((task) => task.id);

describe("sortTasks with completedDate / createdDate / filePath", () => {
	const settings = createMockPlugin().settings;

	const sortBy = (tasks: Task[], criteria: SortCriterion[]) =>
		ids(sortTasks(tasks, criteria, settings));

	it("sorts by completion date like the other date criteria", () => {
		const tasks = [
			makeTask("open", "a.md", 1),
			makeTask("old", "a.md", 2, { completedDate: day("2024-01-01") }, true),
			makeTask("recent", "a.md", 3, { completedDate: day("2024-03-01") }, true),
			makeTask("mid", "a.md", 4, { completedDate: day("2024-02-01") }, true),
		];

		// Ascending: Earlier -> Later -> None
		expect(sortBy(tasks, [{ field: "completedDate", order: "asc" }])).toEqual(
			["old", "mid", "recent", "open"],
		);
		// Descending: None -> Later -> Earlier (most recently done first)
		expect(
			sortBy(tasks, [{ field: "completedDate", order: "desc" }]),
		).toEqual(["open", "recent", "mid", "old"]);
	});

	it("sorts by task created date", () => {
		const tasks = [
			makeTask("b", "a.md", 1, { createdDate: day("2024-02-01") }),
			makeTask("none", "a.md", 2),
			makeTask("a", "a.md", 3, { createdDate: day("2024-01-01") }),
		];

		expect(sortBy(tasks, [{ field: "createdDate", order: "asc" }])).toEqual([
			"a",
			"b",
			"none",
		]);
		expect(sortBy(tasks, [{ field: "createdDate", order: "desc" }])).toEqual(
			["none", "b", "a"],
		);
	});

	it("groups tasks by file path and keeps document order within a file", () => {
		const tasks = [
			makeTask("file10-l1", "notes/file10.md", 1),
			makeTask("file2-l9", "notes/file2.md", 9),
			makeTask("file10-l0", "notes/file10.md", 0),
			makeTask("file2-l3", "notes/file2.md", 3),
			makeTask("alpha-l5", "Alpha.md", 5),
		];

		// Natural, case-insensitive order: Alpha < notes/file2 < notes/file10
		expect(sortBy(tasks, [{ field: "filePath", order: "asc" }])).toEqual([
			"alpha-l5",
			"file2-l3",
			"file2-l9",
			"file10-l0",
			"file10-l1",
		]);
		// Descending reverses the files, not the lines inside a file
		expect(sortBy(tasks, [{ field: "filePath", order: "desc" }])).toEqual([
			"file10-l0",
			"file10-l1",
			"file2-l3",
			"file2-l9",
			"alpha-l5",
		]);
	});

	it("applies the next criterion within a file", () => {
		const tasks = [
			makeTask("b-low", "b.md", 0, { priority: 1 }),
			makeTask("a-low", "a.md", 0, { priority: 1 }),
			makeTask("a-high", "a.md", 1, { priority: 5 }),
		];

		expect(
			sortBy(tasks, [
				{ field: "filePath", order: "asc" },
				{ field: "priority", order: "desc" },
			]),
		).toEqual(["a-high", "a-low", "b-low"]);
	});
});

describe("sortTasksInDocument with completedDate", () => {
	it("puts the most recently completed task first", () => {
		const originalContent = `
- [x] Done first ✅ 2025-01-01
- [x] Done last ✅ 2025-01-03
- [x] Done second ✅ 2025-01-02`;

		const result = sortTasksInDocument(
			createMockEditorView(originalContent),
			createMockPlugin({
				preferMetadataFormat: "tasks",
				sortTasks: true,
				sortCriteria: [{ field: "completedDate", order: "desc" }],
			}),
			true,
		);

		expect(result).toEqual(`
- [x] Done last ✅ 2025-01-03
- [x] Done second ✅ 2025-01-02
- [x] Done first ✅ 2025-01-01`);
	});
});
