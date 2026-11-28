/**
 * Settings tabs are rendered with the SettingsModal as their `settingTab`
 * and call `settingTab.display()` after a change that shows or hides
 * dependent settings. The modal must provide it and re-render the tab.
 */

jest.mock("@/translations/helper", () => ({
	t: (key: string) => key,
}));

jest.mock("obsidian", () => {
	const actual = jest.requireActual("../__mocks__/obsidian");

	class ButtonComponent {
		buttonEl: HTMLButtonElement;
		constructor(containerEl: HTMLElement) {
			this.buttonEl = document.createElement("button");
			containerEl.appendChild(this.buttonEl);
		}
		setClass(cls: string) {
			this.buttonEl.classList.add(cls);
			return this;
		}
		onClick(fn: () => void) {
			this.buttonEl.addEventListener("click", fn);
			return this;
		}
	}

	return {
		...actual,
		ButtonComponent,
		Platform: { isMobile: false, isPhone: false, isDesktopApp: true },
		requireApiVersion: () => true,
	};
});

const mockRenderIndexSettingsTab = jest.fn();

jest.mock("@/components/features/settings/index", () => {
	const noop = () => undefined;
	return {
		renderAboutSettingsTab: noop,
		renderBetaTestSettingsTab: noop,
		renderHabitSettingsTab: noop,
		renderInterfaceSettingsTab: noop,
		renderProgressSettingsTab: noop,
		renderTaskStatusSettingsTab: noop,
		renderDatePrioritySettingsTab: noop,
		renderTaskFilterSettingsTab: noop,
		renderWorkflowSettingsTab: noop,
		renderQuickCaptureSettingsTab: noop,
		renderTaskHandlerSettingsTab: noop,
		renderViewSettingsTab: noop,
		renderProjectSettingsTab: noop,
		renderRewardSettingsTab: noop,
		renderTimelineSidebarSettingsTab: noop,
		renderIndexSettingsTab: (...args: unknown[]) =>
			mockRenderIndexSettingsTab(...args),
		IcsSettingsComponent: class {},
		CalendarSettingsComponent: class {},
		renderDesktopIntegrationSettingsTab: noop,
		renderCalendarViewSettingsTab: noop,
	};
});
jest.mock("@/components/features/settings/tabs/FileFilterSettingsTab", () => ({
	renderFileFilterSettingsTab: () => undefined,
}));
jest.mock("@/components/features/settings/tabs/TimeParsingSettingsTab", () => ({
	renderTimeParsingSettingsTab: () => undefined,
}));
jest.mock("@/components/features/settings/tabs/TaskTimerSettingsTab", () => ({
	renderTaskTimerSettingTab: () => undefined,
}));
jest.mock("@/components/features/settings/tabs/BasesSettingsTab", () => ({
	renderBasesSettingsTab: () => undefined,
}));
jest.mock("@/components/features/settings/tabs/WorkspaceSettingTab", () => ({
	renderWorkspaceSettingsTab: () => undefined,
}));
jest.mock("@/components/ui/modals/IframeModal", () => ({
	IframeModal: class {},
}));

import { SettingsModal } from "@/components/features/settings/SettingsModal";

function installObsidianDomHelpers() {
	function createEl(
		this: Node,
		tag: string,
		options?: any,
		callback?: (el: HTMLElement) => void,
	) {
		const el = document.createElement(tag);
		const o = typeof options === "string" ? { cls: options } : options;
		if (o?.cls) el.className = Array.isArray(o.cls) ? o.cls.join(" ") : o.cls;
		if (o?.text !== undefined) el.textContent = String(o.text);
		if (o?.attr) {
			for (const [key, value] of Object.entries(o.attr)) {
				el.setAttribute(key, String(value));
			}
		}
		if (o?.placeholder) el.setAttribute("placeholder", o.placeholder);
		this.appendChild(el);
		callback?.(el);
		return el;
	}

	const proto = HTMLElement.prototype as any;
	proto.createEl = createEl;
	proto.createDiv = function (options?: any, callback?: any) {
		return createEl.call(this, "div", options, callback);
	};
	proto.createSpan = function (options?: any, callback?: any) {
		return createEl.call(this, "span", options, callback);
	};
	proto.empty = function () {
		while (this.firstChild) this.removeChild(this.firstChild);
	};
	proto.addClass = function (...classes: string[]) {
		this.classList.add(...classes);
	};
	proto.removeClass = function (...classes: string[]) {
		this.classList.remove(...classes);
	};
	proto.toggleClass = function (cls: string | string[], value?: boolean) {
		for (const c of Array.isArray(cls) ? cls : [cls]) {
			this.classList.toggle(c, value);
		}
	};
}

describe("SettingsModal.display()", () => {
	let modal: SettingsModal;

	beforeAll(() => {
		installObsidianDomHelpers();
	});

	beforeEach(() => {
		jest.useFakeTimers();
		mockRenderIndexSettingsTab.mockReset();
		mockRenderIndexSettingsTab.mockImplementation(
			(_settingTab: unknown, containerEl: HTMLElement) => {
				containerEl.createDiv({
					cls: "probe",
					text: String(mockRenderIndexSettingsTab.mock.calls.length),
				});
			},
		);

		modal = new SettingsModal({} as any, { settings: {} } as any);
		document.body.appendChild(modal.modalEl as HTMLElement);
		modal.onOpen();
	});

	afterEach(() => {
		(modal.modalEl as HTMLElement).remove();
		jest.clearAllTimers();
		jest.useRealTimers();
	});

	it("re-renders the current tab for the settingTab passed to tabs", () => {
		// The desktop modal opens on the "index" tab
		expect(mockRenderIndexSettingsTab).toHaveBeenCalledTimes(1);
		const [settingTab] = mockRenderIndexSettingsTab.mock.calls[0];
		expect(settingTab).toBe(modal);

		(settingTab as { display: () => void }).display();

		expect(mockRenderIndexSettingsTab).toHaveBeenCalledTimes(2);
		const probes = (modal.contentEl as HTMLElement).querySelectorAll(
			".vertical-tab-content-body .probe",
		);
		expect(probes).toHaveLength(1);
		expect(probes[0].textContent).toBe("2");
		// Header stays above the re-rendered body
		expect(
			(modal.contentEl as HTMLElement).querySelectorAll(
				".vertical-tab-content-header",
			),
		).toHaveLength(1);
	});

	it("does nothing once the modal has been closed", () => {
		(modal.modalEl as HTMLElement).remove();

		modal.display();

		expect(mockRenderIndexSettingsTab).toHaveBeenCalledTimes(1);
	});
});
