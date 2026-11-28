/**
 * #489: the task count next to a project in the Fluent sidebar didn't match
 * the tasks the project shows. The list counted every indexed task, also the
 * ones the Projects view hides (completed tasks with "Hide completed and
 * abandoned tasks", tasks excluded by the global filter), and in tree mode the
 * count of a parent project grew each time the list was rendered.
 */
jest.mock("@/components/features/fluent/components/ProjectPopover", () => ({
	ProjectPopover: class {},
	ProjectModal: class {},
	EditProjectModal: class {},
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { ProjectList } from "@/components/features/fluent/components/ProjectList";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import type { Task } from "@/types/task";

function installDomHelpers() {
	const proto = HTMLElement.prototype as any;
	const create = function (this: HTMLElement, tag: string, o: any = {}) {
		const el = document.createElement(tag);
		if (o.cls) el.className = o.cls;
		if (o.text) el.textContent = o.text;
		for (const [k, v] of Object.entries(o.attr ?? {})) {
			el.setAttribute(k, String(v));
		}
		this.appendChild(el);
		return el;
	};
	proto.createDiv = function (o?: any) {
		return create.call(this, "div", o);
	};
	proto.createSpan = function (o?: any) {
		return create.call(this, "span", o);
	};
	proto.empty = function () {
		this.replaceChildren();
	};
	proto.addClass = function (cls: string) {
		this.classList.add(cls);
	};
	proto.removeClass = function (cls: string) {
		this.classList.remove(cls);
	};
}

function makeTask(id: string, project: string, completed = false): Task {
	return {
		id,
		content: id,
		filePath: "a.md",
		line: 0,
		completed,
		status: completed ? "x" : " ",
		originalMarkdown: `- [${completed ? "x" : " "}] ${id}`,
		metadata: { tags: [], children: [], project },
	} as Task;
}

const tasks = [
	makeTask("w1", "Work"),
	makeTask("w2", "Work", true),
	makeTask("s1", "Work/Sub"),
	makeTask("d1", "Done", true),
];

function createList(hideCompleted: boolean, isTreeView = false) {
	const plugin: any = {
		app: {
			loadLocalStorage: () => null,
			saveLocalStorage: () => {},
			workspace: { on: () => ({}), offref: () => {}, trigger: () => {} },
		},
		settings: {
			...DEFAULT_SETTINGS,
			viewConfiguration: DEFAULT_SETTINGS.viewConfiguration.map((v) =>
				v.id === "projects"
					? { ...v, hideCompletedAndAbandonedTasks: hideCompleted }
					: v,
			),
		},
		dataflowOrchestrator: {
			getQueryAPI: () => ({ getAllTasks: async () => tasks }),
		},
	};
	const containerEl = document.createElement("div");
	const list = new ProjectList(containerEl, plugin, () => {}, isTreeView);
	return { list, containerEl };
}

function shownCounts(containerEl: HTMLElement): Record<string, string> {
	const counts: Record<string, string> = {};
	containerEl
		.querySelectorAll<HTMLElement>(".fluent-project-item[data-project-id]")
		.forEach((item) => {
			counts[item.dataset.projectId ?? ""] =
				item.querySelector(".fluent-project-count")?.textContent ?? "";
		});
	return counts;
}

describe("Fluent sidebar project counts (#489)", () => {
	beforeAll(installDomHelpers);

	it("counts only the tasks the Projects view shows", async () => {
		const { list, containerEl } = createList(true);
		await (list as any).loadProjects();

		expect(shownCounts(containerEl)).toEqual({
			Work: "1",
			"Work/Sub": "1",
		});
	});

	it("still counts completed tasks when the Projects view shows them", async () => {
		const { list, containerEl } = createList(false);
		await (list as any).loadProjects();

		expect(shownCounts(containerEl)).toEqual({
			Work: "2",
			"Work/Sub": "1",
			Done: "1",
		});
	});

	it("keeps parent counts stable across renders in tree mode", async () => {
		const { list, containerEl } = createList(true, true);
		await (list as any).loadProjects();
		expect(shownCounts(containerEl).Work).toBe("2");

		// Expanding re-renders the tree
		(list as any).toggleNodeExpanded("Work");
		(list as any).toggleNodeExpanded("Work");
		expect(shownCounts(containerEl).Work).toBe("2");
		expect(list.getProjects().find((p) => p.name === "Work")?.taskCount).toBe(
			1,
		);
	});
});
