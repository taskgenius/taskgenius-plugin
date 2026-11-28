import type { RootFilterState } from "@/components/features/task/filter/ViewTaskFilter";
import {
	clearProjectSelectionFilter,
	PROJECT_SELECTION_GROUP_PREFIX,
} from "@/modules/view-tasks/projectSelectionFilter";

// Same shape FluentTaskView builds when a project is picked in the sidebar
function projectSelectionGroup(project: string) {
	return {
		id: `${PROJECT_SELECTION_GROUP_PREFIX}1700000000000`,
		groupCondition: "all" as const,
		filters: [
			{
				id: "fluent-proj-filter-1700000000000",
				property: "project",
				condition: "is",
				value: project,
			},
		],
	};
}

describe("clearProjectSelectionFilter (#553)", () => {
	it("removes the filter added by a sidebar project selection", () => {
		const state: RootFilterState = {
			rootCondition: "all",
			filterGroups: [projectSelectionGroup("Work")],
		};

		const result = clearProjectSelectionFilter(state);

		expect(result.changed).toBe(true);
		expect(result.filterState?.filterGroups).toEqual([]);
		expect(result.selectedProject).toBeUndefined();
		// The original state is not mutated
		expect(state.filterGroups).toHaveLength(1);
	});

	it("keeps filters the user added through the filter UI", () => {
		const userGroup = {
			id: "user-group",
			groupCondition: "all" as const,
			filters: [
				{ id: "f1", property: "priority", condition: "is", value: "3" },
				{ id: "f2", property: "project", condition: "is", value: "Home" },
			],
		};
		const state: RootFilterState = {
			rootCondition: "any",
			filterGroups: [userGroup, projectSelectionGroup("Work")],
		};

		const result = clearProjectSelectionFilter(state);

		expect(result.changed).toBe(true);
		expect(result.filterState).toEqual({
			rootCondition: "any",
			filterGroups: [userGroup],
		});
		expect(result.selectedProject).toBe("Home");
	});

	it("leaves the state alone when no project is selected from the sidebar", () => {
		const state: RootFilterState = {
			rootCondition: "all",
			filterGroups: [
				{
					id: "user-group",
					groupCondition: "all",
					filters: [
						{ id: "f1", property: "tags", condition: "contains", value: "#a" },
					],
				},
			],
		};

		const result = clearProjectSelectionFilter(state);

		expect(result.changed).toBe(false);
		expect(result.filterState).toBe(state);
		expect(clearProjectSelectionFilter(null)).toEqual({
			filterState: null,
			selectedProject: undefined,
			changed: false,
		});
	});
});
