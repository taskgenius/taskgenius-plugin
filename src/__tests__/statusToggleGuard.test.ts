import {
	createMockApp,
	createMockPlugin,
	createMockTransaction,
} from "./mockUtils";
import {
	findTaskStatusChanges,
	handleCycleCompleteStatusTransaction,
} from "../editor-extensions/task-operations/status-cycler";
import { handleAutoDateManagerTransaction } from "../editor-extensions/date-time/date-manager";
import { handleParentTaskUpdateTransaction } from "../editor-extensions/autocomplete/parent-task-updater";
import { buildIndentString } from "../utils";
import { TaskProgressBarSettings } from "../common/setting-definition";

/** A user (or Obsidian) replacing the mark of "- [ ] Task" with `mark` */
function markReplacement(mark: string, userEvent?: string) {
	return createMockTransaction({
		startStateDocContent: "- [ ] Task\n- [ ] Other",
		newDocContent: `- [${mark}] Task\n- [ ] Other`,
		changes: [{ fromA: 3, toA: 4, fromB: 3, toB: 4, insertedText: mark }],
		isUserEvent: userEvent,
	});
}

const insertionEvents = ["input.paste", "input.drop", "input.type.compose"];

describe("status automations only react to checkbox toggles", () => {
	const mockApp = createMockApp();

	describe("status cycler", () => {
		const plugin = createMockPlugin({ enableCycleCompleteStatus: true });

		it("ignores a plugin rewriting the whole line without changing the mark (#409)", () => {
			// Easy Typing capitalizes the first letter by replacing the line's
			// text from its start, checkbox included
			const tr = createMockTransaction({
				startStateDocContent: "- [ ] a\n- [ ] Other",
				newDocContent: "- [ ] A\n- [ ] Other",
				changes: [
					{
						fromA: 0,
						toA: 7,
						fromB: 0,
						toB: 7,
						insertedText: "- [ ] A",
					},
				],
				isUserEvent: "EasyTyping.change",
			});

			expect(findTaskStatusChanges(tr, false, plugin)).toEqual([]);
			expect(handleCycleCompleteStatusTransaction(tr, mockApp, plugin)).toBe(
				tr,
			);
		});

		it("ignores a markdown link inserted right after the checkbox (#343, #351)", () => {
			const link = "[report.pdf](file:///Users/me/report.pdf)";
			const tr = createMockTransaction({
				startStateDocContent: "- [ ] \n- [ ] Other",
				newDocContent: `- [ ] ${link}\n- [ ] Other`,
				changes: [
					{
						fromA: 6,
						toA: 6,
						fromB: 6,
						toB: 6 + link.length,
						insertedText: link,
					},
				],
			});

			expect(findTaskStatusChanges(tr, false, plugin)).toEqual([]);
			expect(handleCycleCompleteStatusTransaction(tr, mockApp, plugin)).toBe(
				tr,
			);
		});

		for (const event of insertionEvents) {
			it(`ignores a mark changed by ${event}`, () => {
				const tr = markReplacement("x", event);
				expect(
					handleCycleCompleteStatusTransaction(tr, mockApp, plugin),
				).toBe(tr);
			});
		}

		it("still cycles a checkbox click", () => {
			const tr = markReplacement("x");
			const result = handleCycleCompleteStatusTransaction(
				tr,
				mockApp,
				plugin,
			);
			expect(result).not.toBe(tr);
			expect(result.changes).toEqual([{ from: 3, to: 4, insert: "/" }]);
		});

		it("still detects a whole-line rewrite that changes the mark", () => {
			const tr = createMockTransaction({
				startStateDocContent: "- [ ] Task\n- [ ] Other",
				newDocContent: "- [x] Task ✅ 2025-01-01\n- [ ] Other",
				changes: [
					{
						fromA: 0,
						toA: 10,
						fromB: 0,
						toB: 23,
						insertedText: "- [x] Task ✅ 2025-01-01",
					},
				],
			});
			const changes = findTaskStatusChanges(tr, false, plugin);
			expect(changes).toHaveLength(1);
			expect(changes[0].currentMark).toBe(" ");
		});

		it("does nothing once cycling is turned off in the settings", () => {
			const disabled = createMockPlugin({
				enableCycleCompleteStatus: false,
			});
			const tr = markReplacement("x");
			expect(
				handleCycleCompleteStatusTransaction(tr, mockApp, disabled),
			).toBe(tr);
		});
	});

	describe("auto date manager", () => {
		const plugin = createMockPlugin({
			autoDateManager: {
				enabled: true,
				manageStartDate: true,
				manageCompletedDate: true,
				manageCancelledDate: true,
				startDateFormat: "YYYY-MM-DD",
				completedDateFormat: "YYYY-MM-DD",
				cancelledDateFormat: "YYYY-MM-DD",
				startDateMarker: "🛫",
				completedDateMarker: "✅",
				cancelledDateMarker: "❌",
			},
		} as Partial<TaskProgressBarSettings>);

		it("adds a completion date for a checkbox click", () => {
			const tr = markReplacement("x");
			expect(handleAutoDateManagerTransaction(tr, mockApp, plugin)).not.toBe(
				tr,
			);
		});

		for (const event of insertionEvents) {
			it(`does not add a date when the mark is changed by ${event}`, () => {
				const tr = markReplacement("x", event);
				expect(
					handleAutoDateManagerTransaction(tr, mockApp, plugin),
				).toBe(tr);
			});
		}
	});

	describe("parent updater", () => {
		const plugin = createMockPlugin({ autoCompleteParent: true });
		const indent = buildIndentString(createMockApp());
		const start = `- [ ] Parent\n${indent}- [ ] Child`;
		const markPos = start.lastIndexOf("[") + 1;

		function childCompleted(userEvent?: string) {
			return createMockTransaction({
				startStateDocContent: start,
				newDocContent: `- [ ] Parent\n${indent}- [x] Child`,
				changes: [
					{
						fromA: markPos,
						toA: markPos + 1,
						fromB: markPos,
						toB: markPos + 1,
						insertedText: "x",
					},
				],
				isUserEvent: userEvent,
			});
		}

		it("completes the parent for a checkbox click", () => {
			const tr = childCompleted();
			expect(
				handleParentTaskUpdateTransaction(tr, mockApp, plugin),
			).not.toBe(tr);
		});

		for (const event of insertionEvents) {
			it(`leaves the parent alone when the mark is changed by ${event}`, () => {
				const tr = childCompleted(event);
				expect(
					handleParentTaskUpdateTransaction(tr, mockApp, plugin),
				).toBe(tr);
			});
		}
	});
});
