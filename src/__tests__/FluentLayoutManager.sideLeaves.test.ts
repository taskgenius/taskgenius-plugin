/**
 * #544: with "Use workspace side leaves" on, the header "Toggle sidebar"
 * button toggles the workspace left split. The narrow-pane auto-collapse
 * (meant for the in-view sidebar) must not toggle that split back.
 */
const buttonClicks: Array<() => void> = [];

jest.mock("obsidian", () => {
	const actual = jest.requireActual("obsidian");
	class ButtonComponent {
		constructor(_el: HTMLElement) {}
		setIcon() {
			return this;
		}
		setTooltip() {
			return this;
		}
		setClass() {
			return this;
		}
		onClick(cb: () => void) {
			buttonClicks.push(cb);
			return this;
		}
	}
	return {
		...actual,
		ButtonComponent,
		ItemView: class {},
		Platform: { isPhone: false },
	};
});
jest.mock("@/components/features/fluent/components/FluentSidebar", () => ({
	FluentSidebar: class {},
}));
jest.mock("@/components/features/task/view/details", () => ({
	TaskDetailsComponent: class {},
}));
jest.mock("@/pages/LeftSidebarView", () => ({
	TG_LEFT_SIDEBAR_VIEW_TYPE: "tg-left-sidebar",
}));
jest.mock(
	"@/components/features/quick-capture/modals/QuickCaptureModalWithSwitch",
	() => ({ QuickCaptureModal: class {} }),
);
jest.mock("@/components/features/task/filter", () => ({
	ViewTaskFilterModal: class {},
	ViewTaskFilterPopover: class {},
}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { FluentLayoutManager } from "@/components/features/fluent/managers/FluentLayoutManager";

function installDomHelpers() {
	const proto = HTMLElement.prototype as any;
	proto.createDiv = function (o: any = {}) {
		const el = document.createElement("div");
		if (o.cls) el.className = o.cls;
		this.appendChild(el);
		return el;
	};
	proto.toggleClass = function (cls: string, value: boolean) {
		this.classList.toggle(cls, value);
	};
}

function createWorkspace() {
	const handlers: Record<string, Array<(...args: any[]) => void>> = {};
	const leftSplit = {
		collapsed: true,
		collapse: jest.fn(() => {
			leftSplit.collapsed = true;
		}),
		expand: jest.fn(() => {
			leftSplit.collapsed = false;
		}),
	};
	return {
		leftSplit,
		on(name: string, cb: (...args: any[]) => void) {
			(handlers[name] ??= []).push(cb);
			return { unload() {} };
		},
		trigger(name: string, ...args: any[]) {
			(handlers[name] ?? []).forEach((cb) => cb(...args));
		},
		ensureSideLeaf: jest.fn().mockResolvedValue(null),
		revealLeaf: jest.fn(),
	};
}

describe("FluentLayoutManager sidebar toggle with side leaves (#544)", () => {
	beforeAll(installDomHelpers);
	beforeEach(() => {
		buttonClicks.length = 0;
	});

	function setup(useWorkspaceSideLeaves: boolean) {
		const workspace = createWorkspace();
		const app: any = { workspace };
		const plugin: any = {
			app,
			settings: { fluentView: { useWorkspaceSideLeaves } },
		};
		const headerEl = document.createElement("div");
		headerEl.appendChild(document.createElement("div")).className =
			"view-header-nav-buttons";

		const layout = new FluentLayoutManager(
			app,
			plugin,
			{ leaf: {} } as any,
			document.createElement("div"),
			headerEl,
			document.createElement("div"),
			() => 0,
		);
		layout.createSidebarToggle();
		const clickToggle = buttonClicks[0];
		return { layout, workspace, clickToggle };
	}

	it("keeps the left split open after the toggle opens it in a narrow pane", () => {
		const { workspace, clickToggle } = setup(true);

		clickToggle();
		expect(workspace.leftSplit.expand).toHaveBeenCalled();

		// Opening the split narrows the Task Genius leaf
		workspace.trigger("task-genius:leaf-width-updated", 500);

		expect(workspace.leftSplit.collapse).not.toHaveBeenCalled();
		expect(workspace.leftSplit.collapsed).toBe(false);
	});

	it("still auto-collapses the in-view sidebar without side leaves", () => {
		const { layout, workspace } = setup(false);

		workspace.trigger("task-genius:leaf-width-updated", 500);

		expect(layout.isSidebarCollapsed).toBe(true);
		expect(workspace.leftSplit.collapse).not.toHaveBeenCalled();
	});
});
