/**
 * Regression test for #551: saving a task from a date input (Inbox details
 * panel, inline editor, metadata editor, table) must not invent a time for a
 * date-only value nor overwrite an explicit time.
 *
 * The suite runs in Asia/Shanghai (UTC+8), where the old UTC-noon storage
 * showed up as "20:00".
 */

jest.mock("obsidian", () => {
	const actual = jest.requireActual("../__mocks__/obsidian");
	// "moment" is mapped to a stub in jest.config.js; load the real library
	return { ...actual, moment: jest.requireActual("moment/moment") };
});

import { formatDate } from "@/utils/date/date-utils";
import {
	localDateStringToTimestamp,
	timestampToLocalDateString,
} from "@/utils/date/date-display-helper";

describe("date input -> task date (#551)", () => {
	it("keeps a date-only value date-only", () => {
		const ts = localDateStringToTimestamp("2026-01-01");
		expect(formatDate(ts)).toBe("2026-01-01");
	});

	it("keeps an unchanged date with an explicit time identical", () => {
		const original = new Date(2026, 0, 1, 14, 0).getTime();
		const value = timestampToLocalDateString(original);

		const ts = localDateStringToTimestamp(value, original);
		expect(ts).toBe(original);
		expect(formatDate(ts)).toBe("2026-01-01 14:00");
	});

	it("keeps an unchanged date-only value identical", () => {
		const original = new Date(2026, 0, 1).getTime();
		const value = timestampToLocalDateString(original);

		expect(localDateStringToTimestamp(value, original)).toBe(original);
	});

	it("keeps the original time when the date is changed", () => {
		const original = new Date(2026, 0, 1, 14, 0).getTime();
		const ts = localDateStringToTimestamp("2026-01-05", original);
		expect(formatDate(ts)).toBe("2026-01-05 14:00");
	});

	it("does not invent a time when the original had none", () => {
		const original = new Date(2026, 0, 1).getTime();
		const ts = localDateStringToTimestamp("2026-01-05", original);
		expect(formatDate(ts)).toBe("2026-01-05");
	});
});
