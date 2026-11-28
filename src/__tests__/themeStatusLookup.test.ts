import * as taskStatusModule from "../common/task-status";
import { allStatusCollections } from "../common/task-status";
import { getThemeStatusCollection } from "../common/task-status/theme-lookup";

describe("getThemeStatusCollection", () => {
	for (const theme of allStatusCollections) {
		it(`resolves the status collection for "${theme}"`, () => {
			const getStatuses = getThemeStatusCollection(theme);
			expect(typeof getStatuses).toBe("function");
			expect(getStatuses!().length).toBeGreaterThan(0);
		});
	}

	it("finds LYTMode, whose export is camel-cased (lytModeSupportedStatuses)", () => {
		// The old lookup built "lytmodeSupportedStatuses", which doesn't exist
		expect(
			(taskStatusModule as Record<string, unknown>)["lytmodeSupportedStatuses"],
		).toBeUndefined();
		expect(getThemeStatusCollection("LYTMode")?.()).toContainEqual([
			"x",
			"Checked",
			"completed",
		]);
	});

	it("returns undefined for an unknown theme", () => {
		expect(getThemeStatusCollection("NoSuchTheme")).toBeUndefined();
	});
});
