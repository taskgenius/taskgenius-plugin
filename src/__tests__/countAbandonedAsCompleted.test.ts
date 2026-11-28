import {
	applyAbandonedAsCompleted,
	formatProgressText,
} from "@/editor-extensions/ui-widgets/progress-bar-widget";
import type TaskProgressBarPlugin from "@/index";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";

// The widget module imports the popover UI, which is not needed here
jest.mock("@/components/ui", () => ({
	showPopoverWithProgressBar: jest.fn(),
}));

const createPlugin = (countAbandonedAsCompleted?: boolean) =>
	({
		settings: {
			...DEFAULT_SETTINGS,
			displayMode: "bracketFraction",
			...(countAbandonedAsCompleted === undefined
				? {}
				: { countAbandonedAsCompleted }),
		},
	}) as unknown as TaskProgressBarPlugin;

// Issue #392: 10 tasks, 4 completed, 3 planned, 2 abandoned, 1 not started
const counts = {
	completed: 4,
	total: 10,
	inProgress: 0,
	abandoned: 2,
	planned: 3,
	notStarted: 1,
};

describe("countAbandonedAsCompleted", () => {
	it("is off by default and keeps the counts unchanged", () => {
		expect(DEFAULT_SETTINGS.countAbandonedAsCompleted).toBe(false);

		const plugin = createPlugin();
		const result = applyAbandonedAsCompleted(counts, plugin);

		expect(result).toEqual(counts);
		expect(formatProgressText(result, plugin)).toBe("[4/10]");
	});

	it("counts abandoned tasks as completed when enabled", () => {
		const plugin = createPlugin(true);
		const result = applyAbandonedAsCompleted(counts, plugin);

		expect(result).toEqual({
			...counts,
			completed: 6,
			abandoned: 0,
		});
		expect(formatProgressText(result, plugin)).toBe("[6/10]");
	});

	it("does not mutate the input counts", () => {
		const input = { ...counts };
		applyAbandonedAsCompleted(input, createPlugin(true));

		expect(input).toEqual(counts);
	});
});
