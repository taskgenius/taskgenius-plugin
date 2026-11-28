/**
 * v10.0.0 timeline sidebar migration: existing users keep the sidebar they had
 * before "Enable Timeline Sidebar" started gating it (#612).
 */
import { createMigrationRegistry } from "@/utils/migration";
import { applyTimelineSidebarUpgrade } from "@/utils/migration/steps/timeline-sidebar-10.0.0";
import {
	DEFAULT_SETTINGS,
	type TaskProgressBarSettings,
} from "@/common/setting-definition";

function settingsWith(
	timeline: Partial<TaskProgressBarSettings["timelineSidebar"]> | undefined,
): TaskProgressBarSettings {
	const settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as TaskProgressBarSettings;
	if (timeline === undefined) {
		delete (settings as Partial<TaskProgressBarSettings>).timelineSidebar;
	} else {
		settings.timelineSidebar = { ...settings.timelineSidebar, ...timeline };
	}
	return settings;
}

describe("v10.0.0 timeline sidebar migration", () => {
	it("enables the sidebar for users upgrading with the old default", async () => {
		const settings = settingsWith({ enableTimelineSidebar: false, autoOpenOnStartup: false });
		const result = await createMigrationRegistry().run(settings, {
			fromVersion: "9.13.1",
			toVersion: "10.0.0",
		});
		expect(result.ok).toBe(true);
		expect(result.executed.map((s) => s.id)).toContain("v10.0.0-timeline-sidebar-enable");
		expect(settings.timelineSidebar.enableTimelineSidebar).toBe(true);
		expect(settings.timelineSidebar.autoOpenOnStartup).toBe(false);
	});

	it("does not start auto-opening a sidebar that never auto-opened", async () => {
		// Before 10.0.0, auto-open needed both flags; with the toggle off it never fired.
		const settings = settingsWith({ enableTimelineSidebar: false, autoOpenOnStartup: true });
		await createMigrationRegistry().run(settings, { fromVersion: "9.14.0-beta.6", toVersion: "10.0.0" });
		expect(settings.timelineSidebar.enableTimelineSidebar).toBe(true);
		expect(settings.timelineSidebar.autoOpenOnStartup).toBe(false);
	});

	it("leaves users who already enabled it unchanged", () => {
		const settings = settingsWith({ enableTimelineSidebar: true, autoOpenOnStartup: true });
		expect(applyTimelineSidebarUpgrade(settings)).toEqual({ changed: false, details: [] });
		expect(settings.timelineSidebar.autoOpenOnStartup).toBe(true);
	});

	it("respects turning the sidebar off after upgrading", async () => {
		const settings = settingsWith({ enableTimelineSidebar: false });
		const result = await createMigrationRegistry().run(settings, {
			fromVersion: "10.0.0",
			toVersion: "10.0.1",
		});
		expect(result.executed.map((s) => s.id)).not.toContain("v10.0.0-timeline-sidebar-enable");
		expect(settings.timelineSidebar.enableTimelineSidebar).toBe(false);
	});

	it("tolerates settings without a timelineSidebar section", () => {
		const settings = settingsWith(undefined);
		expect(applyTimelineSidebarUpgrade(settings)).toEqual({ changed: false, details: [] });
	});
});
