/**
 * Forecast option "Show completed tasks on their completion date" (#510):
 * completed tasks are placed on the day they were completed instead of their
 * scheduled/due date. Off by default, so existing forecasts are unchanged.
 */

jest.mock("@/translations/helper", () => ({
	t: (key: string) => key,
}));
// Rendering is not exercised here
jest.mock("@/components/features/task/view/calendar", () => ({
	CalendarComponent: class {},
}));
jest.mock("@/components/features/task/view/listItem", () => ({
	TaskListItemComponent: class {},
}));
jest.mock("@/components/features/task/view/treeItem", () => ({
	TaskTreeItemComponent: class {},
}));
jest.mock("@/components/features/task/view/TaskList", () => ({
	TaskListRendererComponent: class {},
}));

import { ForecastComponent } from "@/components/features/task/view/forecast";
import { Task } from "@/types/task";

interface ForecastInternals {
	allTasks: Task[];
	pastTasks: Task[];
	todayTasks: Task[];
	futureTasks: Task[];
	selectedDate: Date;
	dateSections: { date: Date; tasks: Task[] }[];
	categorizeTasks(): void;
	calculateFilteredDateSections(): void;
}

const DAY = 24 * 60 * 60 * 1000;

function startOfToday(): number {
	const date = new Date();
	date.setHours(0, 0, 0, 0);
	return date.getTime();
}

function makeTask(
	id: string,
	completed: boolean,
	metadata: Partial<Task["metadata"]>,
): Task {
	return {
		id,
		content: id,
		filePath: "tasks.md",
		line: 0,
		completed,
		status: completed ? "x" : " ",
		originalMarkdown: `- [${completed ? "x" : " "}] ${id}`,
		metadata: { tags: [], children: [], ...metadata },
	} as Task;
}

function createForecast(showCompletedOnCompletionDate?: boolean) {
	const plugin = {
		settings: {
			viewConfiguration: [
				{
					id: "forecast",
					sortCriteria: [],
					specificConfig: {
						viewType: "forecast",
						...(showCompletedOnCompletionDate === undefined
							? {}
							: { showCompletedOnCompletionDate }),
					},
				},
			],
		},
	};
	const forecast = new ForecastComponent(
		document.createElement("div"),
		{} as never,
		plugin as never,
	);
	return forecast as unknown as ForecastInternals;
}

describe("ForecastComponent completed tasks by completion date", () => {
	const today = startOfToday();
	const tasks = [
		// Done today, was scheduled for next week
		makeTask("done-today", true, {
			scheduledDate: today + 7 * DAY,
			completedDate: today + 10 * 60 * 60 * 1000,
		}),
		// Done yesterday, no scheduled/due date
		makeTask("done-yesterday", true, { completedDate: today - DAY }),
		// Open task due tomorrow: never affected
		makeTask("open-tomorrow", false, { dueDate: today + DAY }),
	];

	const ids = (list: Task[]) => list.map((task) => task.id).sort();

	for (const option of [undefined, false]) {
		it(`keeps using scheduled/due dates when the option is ${String(option)}`, () => {
			const forecast = createForecast(option);
			forecast.allTasks = tasks;
			forecast.categorizeTasks();

			expect(ids(forecast.todayTasks)).toEqual([]);
			expect(ids(forecast.pastTasks)).toEqual([]);
			expect(ids(forecast.futureTasks)).toEqual([
				"done-today",
				"open-tomorrow",
			]);
		});
	}

	it("places completed tasks on their completion date when enabled", () => {
		const forecast = createForecast(true);
		forecast.allTasks = tasks;
		forecast.categorizeTasks();

		expect(ids(forecast.todayTasks)).toEqual(["done-today"]);
		expect(ids(forecast.pastTasks)).toEqual(["done-yesterday"]);
		expect(ids(forecast.futureTasks)).toEqual(["open-tomorrow"]);
	});

	it("shows what was completed on a past day selected in the calendar", () => {
		const forecast = createForecast(true);
		forecast.allTasks = tasks;
		forecast.selectedDate = new Date(today - DAY);
		forecast.calculateFilteredDateSections();

		const yesterday = forecast.dateSections.find(
			(section) => section.date.getTime() === today - DAY,
		);
		expect(yesterday && ids(yesterday.tasks)).toEqual(["done-yesterday"]);
	});
});
