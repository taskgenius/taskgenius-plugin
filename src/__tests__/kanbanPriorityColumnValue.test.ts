jest.mock("../components/features/kanban/kanban-column", () => ({
	KanbanColumnComponent: class {},
}));
jest.mock("../components/features/kanban/kanban-card", () => ({
	clearTagColorCache: jest.fn(),
}));

import { KanbanComponent } from "../components/features/kanban/kanban";

describe("Kanban priority column value", () => {
	const getColumnValueFromTitle = (title: string) =>
		(KanbanComponent.prototype as any).getColumnValueFromTitle.call(
			{},
			title,
			"priority",
		);

	it("maps each default priority column title to its priority value", () => {
		expect(getColumnValueFromTitle("🔺 Highest")).toBe(5);
		expect(getColumnValueFromTitle("⏫ High")).toBe(4);
		expect(getColumnValueFromTitle("🔼 Medium")).toBe(3);
		expect(getColumnValueFromTitle("🔽 Low")).toBe(2);
		expect(getColumnValueFromTitle("⏬ Lowest")).toBe(1);
		expect(getColumnValueFromTitle("No Priority")).toBeNull();
	});
});
