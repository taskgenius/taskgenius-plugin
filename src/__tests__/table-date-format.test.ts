jest.mock("@/components/ui/inputs/AutoComplete", () => ({
	ProjectSuggest: class {},
	TagSuggest: class {},
	ContextSuggest: class {},
}));

import { TableView } from "@/components/features/table/TableView";
import { TreeManager } from "@/components/features/table/TreeManager";
import type {
	TableColumn,
	TableRow,
} from "@/components/features/table/TableTypes";
import type { Task } from "@/types/task";

/**
 * Issue #565: the table view printed dates with toLocaleDateString(), so they
 * followed the app locale (often m/d/yyyy) instead of the YYYY-MM-DD dates
 * the notes and the other date displays use.
 */

const MARCH_19 = new Date(2026, 2, 19).getTime();

const dateColumns: TableColumn[] = [
	"dueDate",
	"startDate",
	"scheduledDate",
	"createdDate",
	"completedDate",
].map((id) => ({
	id,
	title: id,
	width: 120,
	sortable: true,
	resizable: true,
	type: "date",
	visible: true,
}));

function task(): Task {
	return {
		id: "task-1",
		content: "Task",
		filePath: "Tasks.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: "- [ ] Task",
		metadata: {
			tags: [],
			children: [],
			dueDate: MARCH_19,
			startDate: MARCH_19,
			scheduledDate: MARCH_19,
			createdDate: MARCH_19,
			completedDate: MARCH_19,
		},
	} as Task;
}

/** The flat (non-tree) row builder of TableView, without rendering a view */
function buildFlatRows(columns: TableColumn[], tasks: Task[]): TableRow[] {
	const view = Object.create(TableView.prototype) as unknown as {
		columns: TableColumn[];
		config: { enableInlineEditing: boolean };
		buildFlatRows(tasks: Task[]): TableRow[];
	};
	view.columns = columns;
	view.config = { enableInlineEditing: false };
	return view.buildFlatRows(tasks);
}

describe("table date format (#565)", () => {
	const expected = Array(dateColumns.length).fill("2026-03-19");

	it("shows every date column as YYYY-MM-DD in list mode", () => {
		const [row] = buildFlatRows(dateColumns, [task()]);

		expect(row.cells.map((cell) => cell.displayValue)).toEqual(expected);
	});

	it("shows every date column as YYYY-MM-DD in tree mode", () => {
		const [row] = new TreeManager(dateColumns).buildTreeRows([task()]);

		expect(row.cells.map((cell) => cell.displayValue)).toEqual(expected);
	});

	it("leaves empty date cells blank", () => {
		const emptyTask = task();
		emptyTask.metadata.dueDate = undefined;

		const [flatRow] = buildFlatRows([dateColumns[0]], [emptyTask]);
		const [treeRow] = new TreeManager([dateColumns[0]]).buildTreeRows([
			emptyTask,
		]);

		expect(flatRow.cells[0].displayValue).toBe("");
		expect(treeRow.cells[0].displayValue).toBe("");
	});
});
