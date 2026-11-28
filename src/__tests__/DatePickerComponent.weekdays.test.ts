/**
 * Regression test for #563 / #499: the date picker grid starts the week on the
 * locale's first day (Monday for de / zh-cn), so the weekday header row must
 * start on the same day instead of being hard-coded to Sunday.
 */

jest.mock("obsidian", () => {
	const actual = jest.requireActual("../__mocks__/obsidian");
	// "moment" is mapped to a stub in jest.config.js; load the real library
	return { ...actual, moment: jest.requireActual("moment/moment") };
});

jest.mock("@/translations/helper", () => ({
	t: (key: string) => key,
}));

import { App, moment } from "obsidian";
import { DatePickerComponent } from "@/components/ui/date-picker/DatePickerComponent";

// Minimal Obsidian DOM helpers used by DatePickerComponent
function installDomHelpers() {
	const proto = HTMLElement.prototype as any;
	proto.empty = function () {
		this.innerHTML = "";
	};
	proto.addClass = function (...cls: string[]) {
		this.classList.add(...cls);
	};
	proto.removeClass = function (...cls: string[]) {
		this.classList.remove(...cls);
	};
	proto.createEl = function (tag: string, o?: { cls?: string; text?: string }) {
		const el = document.createElement(tag);
		if (o?.cls) el.className = o.cls;
		if (o?.text !== undefined) el.textContent = o.text;
		this.appendChild(el);
		return el;
	};
	proto.createDiv = function (o?: any) {
		return this.createEl("div", o);
	};
	proto.createSpan = function (o?: any) {
		return this.createEl("span", o);
	};
}

function renderPicker(initialDate: string): HTMLElement {
	const host = document.createElement("div");
	const picker = new DatePickerComponent(host, new App(), undefined, initialDate);
	picker.load();
	return host;
}

function headers(host: HTMLElement): (string | null)[] {
	return Array.from(host.querySelectorAll(".calendar-day-header")).map(
		(el) => el.textContent
	);
}

function headerForDate(host: HTMLElement, date: string): string | null {
	const days = Array.from(host.querySelectorAll(".calendar-day"));
	const index = days.findIndex((el) => el.getAttribute("data-date") === date);
	return index === -1 ? null : headers(host)[index % 7];
}

describe("DatePickerComponent weekday headers", () => {
	beforeAll(() => {
		installDomHelpers();
		jest.requireActual("moment/locale/de");
		jest.requireActual("moment/locale/zh-cn");
	});

	afterEach(() => {
		moment.locale("en");
	});

	it("keeps Sunday-first headers for a Sunday-first locale", () => {
		moment.locale("en");
		const host = renderPicker("2026-03-10");

		expect(headers(host)).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
		expect(headerForDate(host, "2026-03-10")).toBe("Tu");
	});

	it("labels 10 March 2026 as Tuesday in a Monday-first locale (#563)", () => {
		moment.locale("de");
		const host = renderPicker("2026-03-10");

		expect(headers(host)[0]).toBe(moment("2026-03-09").format("dd")); // Monday
		expect(headerForDate(host, "2026-03-10")).toBe(
			moment("2026-03-10").format("dd")
		);
	});

	it("puts the Sunday header over the last column in zh-cn (#499)", () => {
		moment.locale("zh-cn");
		const host = renderPicker("2025-11-09"); // a Sunday

		const sundayLabel = moment("2025-11-09").format("dd");
		expect(headers(host)[6]).toBe(sundayLabel);
		expect(headerForDate(host, "2025-11-09")).toBe(sundayLabel);
	});
});
