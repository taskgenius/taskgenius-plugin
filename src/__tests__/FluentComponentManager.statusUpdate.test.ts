function mockViewComponent() {
	return class MockViewComponent {
		static instances: MockViewComponent[] = [];
		args: any[];
		containerEl = { hide: jest.fn(), show: jest.fn() };
		setTasks = jest.fn();
		setViewMode = jest.fn();

		constructor(...args: any[]) {
			this.args = args;
			MockViewComponent.instances.push(this);
		}
		load() {}
		unload() {}
	};
}

jest.mock("@/components/features/task/view/content", () => ({
	ContentComponent: mockViewComponent(),
}));
jest.mock("@/components/features/task/view/forecast", () => ({
	ForecastComponent: mockViewComponent(),
}));
jest.mock("@/components/features/task/view/tags", () => ({
	TagsComponent: mockViewComponent(),
}));
jest.mock("@/components/features/task/view/projects", () => ({
	ProjectsComponent: mockViewComponent(),
}));
jest.mock("@/components/features/task/view/review", () => ({
	ReviewComponent: mockViewComponent(),
}));
jest.mock("@/components/features/habit/habit", () => ({
	Habit: mockViewComponent(),
}));
jest.mock("@/components/features/calendar", () => ({
	CalendarComponent: mockViewComponent(),
}));
jest.mock("@/components/features/kanban/kanban", () => ({
	KanbanComponent: mockViewComponent(),
}));
jest.mock("@/components/features/gantt/gantt", () => ({
	GanttComponent: mockViewComponent(),
}));
jest.mock("@/components/features/task/view/TaskPropertyTwoColumnView", () => ({
	TaskPropertyTwoColumnView: mockViewComponent(),
}));
jest.mock("@/components/features/table/TableViewAdapter", () => ({
	TableViewAdapter: mockViewComponent(),
}));
jest.mock("@/components/features/quadrant/quadrant", () => ({
	QuadrantComponent: mockViewComponent(),
}));
jest.mock(
	"@/components/features/quick-capture/modals/QuickCaptureModalWithSwitch",
	() => ({ QuickCaptureModal: jest.fn() }),
);
jest.mock("@/components/features/fluent/components/FluentTopNavigation", () => ({
	TopNavigation: jest.fn(),
}));
jest.mock("@/utils/task/task-filter-utils", () => ({
	filterTasks: jest.fn(() => []),
}));

import { FluentComponentManager } from "@/components/features/fluent/managers/FluentComponentManager";
import { KanbanComponent } from "@/components/features/kanban/kanban";
import { QuadrantComponent } from "@/components/features/quadrant/quadrant";

function createManager() {
	const onKanbanTaskStatusUpdate = jest.fn();
	const manager = new FluentComponentManager(
		{} as any,
		{ settings: {} } as any,
		{
			createDiv: () => ({ hide: jest.fn(), show: jest.fn() }),
			querySelectorAll: () => [],
		} as any,
		{ addChild: jest.fn(), removeChild: jest.fn() } as any,
		{
			onTaskSelected: jest.fn(),
			onTaskCompleted: jest.fn(),
			onTaskUpdate: jest.fn(),
			onTaskContextMenu: jest.fn(),
			onKanbanTaskStatusUpdate,
		},
	);
	manager.initializeViewComponents();
	return { manager, onKanbanTaskStatusUpdate };
}

function lastInstance(componentClass: unknown): { args: any[] } {
	const instances = (componentClass as any).instances as { args: any[] }[];
	return instances[instances.length - 1];
}

describe("FluentComponentManager special view status updates", () => {
	it("forwards Status (kanban) view status updates to the view handler", async () => {
		const { manager, onKanbanTaskStatusUpdate } = createManager();

		manager.switchView("kanban", [], [], null, "list");

		const kanban = lastInstance(KanbanComponent);
		expect(kanban.args[5]).toBe("kanban");
		const params = kanban.args[4];
		expect(typeof params.onTaskStatusUpdate).toBe("function");
		await params.onTaskStatusUpdate("tasks.md-L1", "/");
		expect(onKanbanTaskStatusUpdate).toHaveBeenCalledWith(
			"tasks.md-L1",
			"/",
		);
	});

	it("forwards Matrix (quadrant) view status updates to the view handler", async () => {
		const { manager, onKanbanTaskStatusUpdate } = createManager();

		manager.switchView("quadrant", [], [], null, "list");

		const quadrant = lastInstance(QuadrantComponent);
		expect(quadrant.args[5]).toBe("quadrant");
		const params = quadrant.args[4];
		expect(typeof params.onTaskStatusUpdate).toBe("function");
		await params.onTaskStatusUpdate("tasks.md-L2", "x");
		expect(onKanbanTaskStatusUpdate).toHaveBeenCalledWith(
			"tasks.md-L2",
			"x",
		);
	});
});
