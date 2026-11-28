/**
 * #525: in tree mode the shared task list renderer (Projects, Tags, Forecast,
 * Review and grouped views) must order top-level tasks by the view's sort
 * rules, like list mode does, instead of by line number.
 */
const renderedRoots: string[] = [];

jest.mock("@/components/features/task/view/treeItem", () => {
	class TaskTreeItemComponent {
		element = document.createElement("div");
		constructor(task: { id: string }) {
			renderedRoots.push(task.id);
		}
		load() {}
		unload() {}
	}
	return { TaskTreeItemComponent };
});
jest.mock("@/components/features/task/view/listItem", () => ({
	TaskListItemComponent: class {},
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { Component } from "obsidian";
import { TaskListRendererComponent } from "@/components/features/task/view/TaskList";
import { DEFAULT_SETTINGS, SortCriterion } from "@/common/setting-definition";
import type { Task } from "@/types/task";
import type TaskProgressBarPlugin from "@/index";

(globalThis as { createFragment?: () => DocumentFragment }).createFragment =
	() => document.createDocumentFragment();
(HTMLElement.prototype as HTMLElement & { empty: () => void }).empty =
	function (this: HTMLElement) {
		this.replaceChildren();
	};

function makeTask(id: string, line: number, priority: number): Task {
	return {
		id,
		content: id,
		filePath: "Tasks.md",
		line,
		completed: false,
		status: " ",
		originalMarkdown: `- [ ] ${id}`,
		metadata: { priority, tags: [], children: [] },
	} as unknown as Task;
}

function makePlugin(sortCriteria?: SortCriterion[]): TaskProgressBarPlugin {
	return {
		settings: {
			...DEFAULT_SETTINGS,
			viewConfiguration: DEFAULT_SETTINGS.viewConfiguration.map((view) =>
				view.id === "projects" ? { ...view, sortCriteria } : view,
			),
		},
	} as unknown as TaskProgressBarPlugin;
}

function renderTree(plugin: TaskProgressBarPlugin, tasks: Task[]): string[] {
	renderedRoots.length = 0;
	const renderer = new TaskListRendererComponent(
		new Component(),
		document.createElement("div"),
		plugin,
		{} as never,
		"projects",
	);
	renderer.renderTasks(
		tasks,
		true,
		new Map(tasks.map((task) => [task.id, task])),
	);
	return [...renderedRoots];
}

describe("TaskListRendererComponent tree mode root order", () => {
	const tasks = [
		makeTask("low", 1, 1),
		makeTask("high", 2, 5),
		makeTask("medium", 3, 3),
	];

	it("applies the view's sort rules to top-level tasks", () => {
		const plugin = makePlugin([{ field: "priority", order: "desc" }]);
		expect(renderTree(plugin, tasks)).toEqual(["high", "medium", "low"]);
	});

	it("keeps document order when the view has no sort rules", () => {
		const plugin = makePlugin(undefined);
		expect(renderTree(plugin, [...tasks].reverse())).toEqual([
			"low",
			"high",
			"medium",
		]);
	});
});
