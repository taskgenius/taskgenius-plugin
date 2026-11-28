import type TaskProgressBarPlugin from "../../index";

/**
 * One command per configured view (Inbox, Forecast, custom views, ...) that
 * opens the Task Genius view on it. Registered at startup so the commands
 * are in the palette before the Task Genius view has been opened.
 */
export function registerViewSwitchCommands(
	plugin: TaskProgressBarPlugin,
): void {
	for (const view of plugin.settings.viewConfiguration ?? []) {
		plugin.addCommand({
			id: `switch-view-${view.id}`,
			name: view.name,
			callback: () => {
				void plugin.openTaskViewAt(view.id);
			},
		});
	}
}
