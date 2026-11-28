import type {
	Filter,
	FilterGroup,
	RootFilterState,
} from "@/components/features/task/filter/ViewTaskFilter";

/**
 * Selecting a project in the Fluent sidebar adds a dedicated filter group with
 * this id prefix to the view's filter state. The group belongs to the project
 * selection only, so it is removed when the user navigates to another view.
 */
export const PROJECT_SELECTION_GROUP_PREFIX = "fluent-proj-group-";

/**
 * Build the filter group for a project picked in the sidebar. With
 * `includeSubprojects` (a parent node of the project tree) it also matches the
 * project's subprojects: "Work" matches "Work" and "Work/...".
 */
export function createProjectSelectionGroup(
	projectId: string,
	timestamp: number,
	includeSubprojects = false,
	separator = "/",
): FilterGroup {
	const filters: Filter[] = [
		{
			id: `fluent-proj-filter-${timestamp}`,
			property: "project",
			condition: "is",
			value: projectId,
		},
	];
	if (includeSubprojects) {
		filters.push({
			id: `fluent-proj-filter-${timestamp}-sub`,
			property: "project",
			condition: "startsWith",
			value: `${projectId}${separator}`,
		});
	}
	return {
		id: `${PROJECT_SELECTION_GROUP_PREFIX}${timestamp}`,
		groupCondition: includeSubprojects ? "any" : "all",
		filters,
	};
}

/**
 * Remove the filter group added by a sidebar project selection.
 *
 * Project filters the user added through the filter UI are kept, and the
 * returned `selectedProject` is derived from them (the same "project is"
 * rule the filter-changed handler uses), so it is undefined when none remain.
 */
export function clearProjectSelectionFilter(
	filterState: RootFilterState | null,
): {
	filterState: RootFilterState | null;
	selectedProject: string | undefined;
	changed: boolean;
} {
	if (!filterState) {
		return { filterState, selectedProject: undefined, changed: false };
	}

	const groups = filterState.filterGroups || [];
	const remainingGroups = groups.filter(
		(group) => !group.id?.startsWith(PROJECT_SELECTION_GROUP_PREFIX),
	);

	let selectedProject: string | undefined;
	for (const group of remainingGroups) {
		for (const filter of group.filters || []) {
			if (
				selectedProject === undefined &&
				filter.property === "project" &&
				filter.condition === "is" &&
				typeof filter.value === "string" &&
				filter.value.trim() !== ""
			) {
				selectedProject = filter.value;
			}
		}
	}

	const changed = remainingGroups.length !== groups.length;
	return {
		filterState: changed
			? { ...filterState, filterGroups: remainingGroups }
			: filterState,
		selectedProject,
		changed,
	};
}
