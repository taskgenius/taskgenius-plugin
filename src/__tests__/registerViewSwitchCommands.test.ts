/**
 * #467: the commands that open a specific view (Inbox, Forecast, custom
 * views, ...) are registered by the plugin at startup instead of by the
 * Task Genius view when it opens.
 */
import { registerViewSwitchCommands } from "@/modules/view-tasks/registerViewSwitchCommands";
import type TaskProgressBarPlugin from "@/index";

interface RegisteredCommand {
	id: string;
	name: string;
	callback: () => void;
}

function createPlugin() {
	const commands: RegisteredCommand[] = [];
	const openTaskViewAt = jest.fn().mockResolvedValue(undefined);
	const plugin = {
		settings: {
			viewConfiguration: [
				{ id: "inbox", name: "Inbox" },
				{ id: "custom-events", name: "Events" },
			],
		},
		addCommand: (command: RegisteredCommand) => {
			commands.push(command);
			return command;
		},
		openTaskViewAt,
	} as unknown as TaskProgressBarPlugin;
	return { plugin, commands, openTaskViewAt };
}

describe("registerViewSwitchCommands", () => {
	it("registers one command per configured view, keeping the old ids", () => {
		const { plugin, commands } = createPlugin();

		registerViewSwitchCommands(plugin);

		expect(commands.map(({ id, name }) => ({ id, name }))).toEqual([
			{ id: "switch-view-inbox", name: "Inbox" },
			{ id: "switch-view-custom-events", name: "Events" },
		]);
	});

	it("opens the Task Genius view on the chosen view", () => {
		const { plugin, commands, openTaskViewAt } = createPlugin();

		registerViewSwitchCommands(plugin);
		commands[1].callback();

		expect(openTaskViewAt).toHaveBeenCalledWith("custom-events");
	});
});
