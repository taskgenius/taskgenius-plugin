/**
 * #493: in the Fluent sidebar's project tree, a parent project's count
 * includes its subprojects, but selecting it only showed the parent's own
 * tasks, and selecting a parent without tasks of its own jumped to its first
 * subproject. Selecting a tree node now shows the node and its subprojects.
 */
jest.mock("@/components/features/fluent/components/ProjectPopover", () => ({
	ProjectPopover: class {},
	ProjectModal: class {},
	EditProjectModal: class {},
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { ProjectList } from "@/components/features/fluent/components/ProjectList";
import { FluentDataManager } from "@/components/features/fluent/managers/FluentDataManager";
import { createProjectSelectionGroup } from "@/modules/view-tasks/projectSelectionFilter";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import type { RootFilterState } from "@/components/features/task/filter/ViewTaskFilter";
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

function makeTask(id: string, project: string): Task {
	return {
		id,
		content: id,
		filePath: "a.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: `- [ ] ${id}`,
		metadata: { tags: [], children: [], project },
	} as Task;
}

const tasks = [
	makeTask("work", "Work"),
	makeTask("sub", "Work/Sub"),
	makeTask("deep", "Work/Sub/Deep"),
	makeTask("shop", "Workshop"),
	makeTask("team-a", "Team/A"),
];

function createPlugin(): any {
	return {
		app: {
			loadLocalStorage: () => null,
			saveLocalStorage: () => {},
			workspace: { on: () => ({}), offref: () => {}, trigger: () => {} },
		},
		settings: { ...DEFAULT_SETTINGS },
		dataflowOrchestrator: {
			getQueryAPI: () => ({ getAllTasks: async () => tasks }),
		},
	};
}

describe("Selecting a parent project shows its subprojects (#493)", () => {
	beforeAll(installDomHelpers);

	async function renderList(isTreeView: boolean) {
		const selections: Array<[string, boolean | undefined]> = [];
		const containerEl = document.createElement("div");
		const list = new ProjectList(
			containerEl,
			createPlugin(),
			(projectId, includeSubprojects) =>
				selections.push([projectId, includeSubprojects]),
			isTreeView,
		);
		await (list as any).loadProjects();
		const click = (projectId: string) => {
			const item = containerEl.querySelector<HTMLElement>(
				`.fluent-project-item[data-project-id="${projectId}"]`,
			);
			expect(item).not.toBeNull();
			item!.click();
		};
		return { list, containerEl, selections, click };
	}

	it("selects a tree node together with its subprojects", async () => {
		const { click, selections, containerEl } = await renderList(true);

		click("Work");
		// "Team" has no tasks of its own: it is selected itself
		click("Team");

		expect(selections).toEqual([
			["Work", true],
			["Team", true],
		]);
		expect(
			containerEl.querySelector(".is-active")?.getAttribute("data-project-id"),
		).toBe("Team");
	});

	it("keeps exact selection for leaves and for the flat list", async () => {
		const tree = await renderList(true);
		(tree.list as any).toggleNodeExpanded("Work");
		tree.click("Work/Sub");
		(tree.list as any).toggleNodeExpanded("Work/Sub");
		tree.click("Work/Sub/Deep");
		expect(tree.selections).toEqual([
			["Work/Sub", true],
			["Work/Sub/Deep", false],
		]);

		const flat = await renderList(false);
		flat.click("Work");
		expect(flat.selections).toEqual([["Work", false]]);
	});

	function filterProjects(group: ReturnType<typeof createProjectSelectionGroup>) {
		const filterState: RootFilterState = {
			rootCondition: "all",
			filterGroups: [group],
		};
		const manager = new FluentDataManager(
			createPlugin(),
			() => "projects",
			() => ({
				liveFilterState: filterState,
				currentFilterState: filterState,
				viewStateFilters: undefined,
				selectedProject: "Work",
				searchQuery: "",
				filterInputValue: "",
			}),
			() => false,
		);
		return manager
			.applyFilters(tasks)
			.map((t) => t.metadata.project)
			.sort();
	}

	it("filters the Projects view to the project and its subprojects", () => {
		expect(filterProjects(createProjectSelectionGroup("Work", 1, true))).toEqual(
			["Work", "Work/Sub", "Work/Sub/Deep"],
		);
		expect(filterProjects(createProjectSelectionGroup("Work", 1))).toEqual([
			"Work",
		]);
	});
});
