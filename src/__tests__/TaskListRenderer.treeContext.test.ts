/**
 * #388: in tree mode a section (e.g. project B in the Projects view) showed
 * every sibling of the ancestors it pulls in as context:
 *
 *   - [ ] task1
 *       - [ ] subtask1 #project/A
 *       - [ ] subtask2 #project/B
 *
 * Project B rendered task1, subtask1 and subtask2. Ancestors may be shown for
 * context, but only along the path to the section's own tasks.
 */
import type { Task } from "@/types/task";

interface RenderedTree {
	task: Task;
	children: Task[];
	taskMap: Map<string, Task>;
}

const mockRendered: RenderedTree[] = [];

jest.mock("@/components/features/task/view/treeItem", () => ({
	TaskTreeItemComponent: class {
		element = document.createElement("div");
		constructor(
			task: Task,
			_context: string,
			_app: unknown,
			_level: number,
			children: Task[],
			taskMap: Map<string, Task>,
		) {
			mockRendered.push({ task, children, taskMap });
		}
		load() {}
		unload() {}
	},
}));
jest.mock("@/components/features/task/view/listItem", () => ({
	TaskListItemComponent: class {},
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { Component } from "obsidian";
import { TaskListRendererComponent } from "@/components/features/task/view/TaskList";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";

function makeTask(
	id: string,
	line: number,
	parent?: string,
	children: string[] = [],
): Task {
	return {
		id,
		content: id,
		filePath: "testnote.md",
		line,
		completed: false,
		status: " ",
		originalMarkdown: `- [ ] ${id}`,
		metadata: { tags: [], children, parent },
	} as Task;
}

/** Children rendered below a task, the way TaskTreeItemComponent finds them */
function renderedChildIds(tree: RenderedTree, id: string): string[] {
	if (id === tree.task.id) return tree.children.map((t) => t.id);
	return Array.from(tree.taskMap.values())
		.filter((t) => t.metadata.parent === id)
		.map((t) => t.id);
}

describe("TaskListRendererComponent tree context (#388)", () => {
	beforeAll(() => {
		(globalThis as any).createFragment = () =>
			document.createDocumentFragment();
		(HTMLElement.prototype as any).empty = function () {
			this.replaceChildren();
		};
	});

	beforeEach(() => {
		mockRendered.length = 0;
	});

	const task1 = makeTask("task1", 0, undefined, ["subtask1", "subtask2"]);
	const subtask1 = makeTask("subtask1", 1, "task1");
	const subtask2 = makeTask("subtask2", 2, "task1", ["detail"]);
	const detail = makeTask("detail", 3, "subtask2");
	const allTasks = new Map(
		[task1, subtask1, subtask2, detail].map((t) => [t.id, t]),
	);

	function render(sectionTasks: Task[]) {
		const renderer = new TaskListRendererComponent(
			new Component(),
			document.createElement("div"),
			{ settings: DEFAULT_SETTINGS } as any,
			{} as any,
			"projects",
		);
		renderer.renderTasks(sectionTasks, true, allTasks);
	}

	it("shows the ancestor of a section task without its other children", () => {
		render([subtask2]);

		expect(mockRendered).toHaveLength(1);
		const tree = mockRendered[0];
		expect(tree.task.id).toBe("task1");
		expect(renderedChildIds(tree, "task1")).toEqual(["subtask2"]);
		// Subtasks of a section task are still shown
		expect(renderedChildIds(tree, "subtask2")).toEqual(["detail"]);
	});

	it("keeps every child of a task that belongs to the section", () => {
		render([task1]);

		expect(mockRendered).toHaveLength(1);
		const tree = mockRendered[0];
		expect(renderedChildIds(tree, "task1")).toEqual([
			"subtask1",
			"subtask2",
		]);
		expect(renderedChildIds(tree, "subtask2")).toEqual(["detail"]);
	});
});
