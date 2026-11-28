/**
 * timeline-sidebar-10.0.0 — keep the timeline sidebar for existing users.
 *
 * Before 10.0.0, `timelineSidebar.enableTimelineSidebar` only gated auto-open
 * on startup (together with `autoOpenOnStartup`); the "Open Timeline Sidebar"
 * command and a sidebar restored from the saved layout ignored it. Since
 * 10.0.0 the option controls every way the sidebar opens (#612), and its
 * default became `true`.
 *
 * Settings are saved as a whole object and merged shallowly on load, so
 * almost every existing user has the old default `false` stored. Without
 * this step they would lose a sidebar they were using. The step keeps the
 * pre-10.0.0 behaviour exactly:
 *   - the sidebar can be opened, so `enableTimelineSidebar` becomes `true`;
 *   - it auto-opened only when both flags were on, so `autoOpenOnStartup`
 *     becomes `oldEnable && oldAutoOpen`.
 * It runs once, when upgrading past 10.0.0; turning the option off later is
 * respected.
 */

import type { TaskProgressBarSettings } from "@/common/setting-definition";
import type { MigrationStep, MigrationStepResult } from "../MigrationRegistry";

export function applyTimelineSidebarUpgrade(
	settings: TaskProgressBarSettings,
): MigrationStepResult {
	const timeline = settings.timelineSidebar;
	if (!timeline || timeline.enableTimelineSidebar === true) {
		return { changed: false, details: [] };
	}
	const autoOpen = Boolean(
		timeline.enableTimelineSidebar && timeline.autoOpenOnStartup,
	);
	const details = [
		`timelineSidebar.enableTimelineSidebar: ${String(timeline.enableTimelineSidebar)} -> true`,
	];
	if (timeline.autoOpenOnStartup !== autoOpen) {
		details.push(
			`timelineSidebar.autoOpenOnStartup: ${String(timeline.autoOpenOnStartup)} -> ${String(autoOpen)}`,
		);
	}
	timeline.enableTimelineSidebar = true;
	timeline.autoOpenOnStartup = autoOpen;
	return { changed: true, details };
}

export const timelineSidebarUpgradeStep: MigrationStep = {
	id: "v10.0.0-timeline-sidebar-enable",
	targetVersion: "10.0.0",
	kind: "transform",
	description:
		"Keep the timeline sidebar available now that Enable Timeline Sidebar gates it",
	apply(settings) {
		return applyTimelineSidebarUpgrade(settings);
	},
};
