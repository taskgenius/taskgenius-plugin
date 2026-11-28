/**
 * View filter date conditions accept relative dates (#276):
 * "today", "tomorrow", "yesterday", "in 3 days", "2 days ago", ...
 */
import { applyAdvancedFilter } from "@/utils/task/task-filter-utils";
import type { RootFilterState } from "@/components/features/task/filter/ViewTaskFilter";
import type { Task } from "@/types/task";

function dayOffset(days: number): number {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + days);
	return d.getTime();
}

function taskDue(dueDate?: number): Task {
	return {
		id: `t-${dueDate ?? "none"}`,
		content: "Task",
		filePath: "a.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: "- [ ] Task",
		metadata: { tags: [], children: [], dueDate },
	} as Task;
}

function dueFilter(
	...conditions: Array<[string, string]>
): RootFilterState {
	return {
		rootCondition: "all",
		filterGroups: [
			{
				id: "g",
				groupCondition: "all",
				filters: conditions.map(([condition, value], i) => ({
					id: `f${i}`,
					property: "dueDate",
					condition,
					value,
				})),
			},
		],
	};
}

const matches = (days: number, state: RootFilterState) =>
	applyAdvancedFilter(taskDue(dayOffset(days)), state);

describe("date filter relative values", () => {
	it("matches today, tomorrow and yesterday", () => {
		expect(matches(0, dueFilter(["is", "today"]))).toBe(true);
		expect(matches(1, dueFilter(["is", "today"]))).toBe(false);
		expect(matches(1, dueFilter(["is", "tomorrow"]))).toBe(true);
		expect(matches(-1, dueFilter(["is", "Yesterday"]))).toBe(true);
	});

	it("matches 'in N days' and 'N days ago'", () => {
		expect(matches(3, dueFilter(["is", "in 3 days"]))).toBe(true);
		expect(matches(2, dueFilter(["is", "in 3 days"]))).toBe(false);
		expect(matches(-2, dueFilter(["is", "2 days ago"]))).toBe(true);
	});

	it("supports relative ranges with comparison conditions", () => {
		const nextWeek = dueFilter([">", "today"], ["<", "in 8 days"]);
		expect(matches(0, nextWeek)).toBe(false);
		expect(matches(1, nextWeek)).toBe(true);
		expect(matches(7, nextWeek)).toBe(true);
		expect(matches(8, nextWeek)).toBe(false);

		const todayOrPast = dueFilter(["<=", "today"]);
		expect(matches(-30, todayOrPast)).toBe(true);
		expect(matches(0, todayOrPast)).toBe(true);
		expect(matches(1, todayOrPast)).toBe(false);
	});

	it("still matches fixed YYYY-MM-DD dates", () => {
		const fixed = dueFilter(["is", "2024-01-15"]);
		expect(
			applyAdvancedFilter(taskDue(new Date(2024, 0, 15).getTime()), fixed),
		).toBe(true);
		expect(
			applyAdvancedFilter(taskDue(new Date(2024, 0, 16).getTime()), fixed),
		).toBe(false);
	});

	it("does not match when the value cannot be parsed", () => {
		const warn = jest.spyOn(console, "warn").mockImplementation();
		expect(matches(0, dueFilter(["is", "not a date"]))).toBe(false);
		warn.mockRestore();
	});
});
