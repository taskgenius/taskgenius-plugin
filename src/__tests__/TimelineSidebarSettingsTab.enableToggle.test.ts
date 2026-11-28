/**
 * Regression test for #464: "Enable Timeline Sidebar" must take effect when
 * toggled — turning it off closes the sidebar, turning it on opens it —
 * instead of only hiding/showing the options below it.
 */

jest.mock("@/translations/helper", () => ({
	t: (key: string) => key,
}));

const toggleHandlers = new Map<string, (value: boolean) => unknown>();

jest.mock("obsidian", () => {
	const actual = jest.requireActual("../__mocks__/obsidian");

	const chain = () => {
		const component: any = {};
		for (const method of [
			"setValue",
			"setLimits",
			"setDynamicTooltip",
			"setButtonText",
			"setCta",
			"onClick",
		]) {
			component[method] = () => component;
		}
		component.onChange = () => component;
		return component;
	};

	class Setting {
		private name = "";

		constructor(_containerEl: HTMLElement) {}

		setName(name: string) {
			this.name = name;
			return this;
		}
		setDesc() {
			return this;
		}
		setHeading() {
			return this;
		}
		addToggle(cb: (toggle: any) => void) {
			const toggle = chain();
			toggle.onChange = (fn: (value: boolean) => unknown) => {
				toggleHandlers.set(this.name, fn);
				return toggle;
			};
			cb(toggle);
			return this;
		}
		addSlider(cb: (slider: any) => void) {
			cb(chain());
			return this;
		}
		addButton(cb: (button: any) => void) {
			cb(chain());
			return this;
		}
	}

	return { ...actual, Setting };
});

import { renderTimelineSidebarSettingsTab } from "@/components/features/settings/tabs/TimelineSidebarSettingsTab";

describe("Timeline sidebar settings - Enable Timeline Sidebar (#464)", () => {
	let plugin: any;
	let settingTab: any;

	const render = (enabled: boolean) => {
		toggleHandlers.clear();
		plugin = {
			settings: {
				timelineSidebar: {
					enableTimelineSidebar: enabled,
					autoOpenOnStartup: false,
					showCompletedTasks: true,
					focusModeByDefault: false,
					maxEventsToShow: 100,
				},
			},
			activateTimelineSidebarView: jest.fn(() => Promise.resolve()),
			closeTimelineSidebarView: jest.fn(),
		};
		settingTab = {
			plugin,
			applySettingsUpdate: jest.fn(),
			display: jest.fn(),
		};
		renderTimelineSidebarSettingsTab(
			settingTab,
			document.createElement("div"),
		);
		const handler = toggleHandlers.get("Enable Timeline Sidebar");
		expect(handler).toBeDefined();
		return handler!;
	};

	beforeEach(() => {
		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("closes the timeline sidebar when the option is turned off", async () => {
		const onChange = render(true);

		await onChange(false);

		expect(plugin.settings.timelineSidebar.enableTimelineSidebar).toBe(
			false,
		);
		expect(settingTab.applySettingsUpdate).toHaveBeenCalled();
		expect(plugin.closeTimelineSidebarView).toHaveBeenCalledTimes(1);
		expect(plugin.activateTimelineSidebarView).not.toHaveBeenCalled();
	});

	it("opens the timeline sidebar without waiting for the re-render", async () => {
		const onChange = render(false);

		await onChange(true);

		expect(plugin.settings.timelineSidebar.enableTimelineSidebar).toBe(
			true,
		);
		expect(plugin.activateTimelineSidebarView).toHaveBeenCalledTimes(1);
		expect(plugin.closeTimelineSidebarView).not.toHaveBeenCalled();

		jest.runOnlyPendingTimers();
		expect(settingTab.display).toHaveBeenCalled();
	});
});
