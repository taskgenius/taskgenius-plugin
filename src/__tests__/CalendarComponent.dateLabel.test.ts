/**
 * #508: the month/year label next to "Today" must follow prev/next/today
 * navigation, which @taskgenius/calendar handles without re-rendering the
 * header.
 */
jest.mock("@taskgenius/calendar", () => ({
	Calendar: class {},
	DateFnsAdapter: class {},
	ViewRegistry: class {
		register() {}
	},
	hideWeekends: jest.fn(),
	workingHours: jest.fn(),
	onlyDays: jest.fn(),
	hideDays: jest.fn(),
}));
jest.mock("@/components/features/calendar/views/tg-agenda-view", () => ({
	TGAgendaView: class {},
}));
jest.mock("@/components/features/calendar/views/tg-year-view", () => ({
	TGYearView: class {},
}));
jest.mock(
	"@/components/features/quick-capture/modals/QuickCaptureModalWithSwitch",
	() => ({ QuickCaptureModal: class {} }),
);
jest.mock("@/components/features/task/view/details", () => ({
	createTaskCheckbox: jest.fn(),
}));
jest.mock("@/utils/adapters/TaskCalendarAdapter", () => ({}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { moment } from "obsidian";
import { CalendarComponent } from "@/components/features/calendar";

describe("CalendarComponent date label (#508)", () => {
	function setup() {
		// Months the view has moved by, read back through the label format
		let offset = 0;
		const currentDate = {
			add: jest.fn(() => {
				offset += 1;
			}),
			subtract: jest.fn(() => {
				offset -= 1;
			}),
			format: () => `month ${offset}`,
		};

		const headerEl = document.createElement("div");
		const label = document.createElement("span");
		label.className = "calendar-current-date";
		label.textContent = "month 0";
		headerEl.appendChild(label);

		const tgCalendar = { prev: jest.fn(), next: jest.fn(), today: jest.fn() };

		const calendar = Object.create(CalendarComponent.prototype);
		Object.assign(calendar, {
			currentViewMode: "month",
			currentDate,
			headerEl,
			tgCalendar,
			plugin: { settings: { customCalendarViews: [] } },
		});
		return { calendar, label, tgCalendar };
	}

	it("updates the label after next and prev", () => {
		const { calendar, label, tgCalendar } = setup();

		calendar.navigate("next");
		expect(tgCalendar.next).toHaveBeenCalled();
		expect(label.textContent).toBe("month 1");

		calendar.navigate("prev");
		calendar.navigate("prev");
		expect(label.textContent).toBe("month -1");
	});

	it("updates the label after going back to today", () => {
		const { calendar, label, tgCalendar } = setup();

		calendar.navigate("next");
		calendar.goToToday();

		expect(tgCalendar.today).toHaveBeenCalled();
		// goToToday replaces currentDate with moment()
		expect(label.textContent).toBe(moment().format("MMMM/YYYY"));
	});
});
