/**
 * Helper functions for displaying dates correctly in the UI
 * Converts between task timestamps (local time) and date input values
 */

import { getLocalDateString } from "./date-formatter";

/**
 * Convert a task timestamp to a local date string for display in date inputs
 *
 * @param timestamp - Task date timestamp (local time)
 * @returns Date string in YYYY-MM-DD format for the local date
 */
export function timestampToLocalDateString(
	timestamp: number | undefined
): string {
	if (!timestamp) return "";
	return getLocalDateString(new Date(timestamp));
}

/**
 * Convert a local date string (YYYY-MM-DD) from a date input to a task timestamp
 *
 * Task dates are local calendar dates: a date-only value is stored at local
 * midnight, the same as the task parser does, so it is written back without a
 * time. When `timeSource` (the field's previous value) carries a time of day,
 * that time is kept on the new date.
 *
 * @param dateString - Date string in YYYY-MM-DD format
 * @param timeSource - Previous timestamp of the field whose time to preserve
 * @returns Local timestamp for the given date
 */
export function localDateStringToTimestamp(
	dateString: string,
	timeSource?: number
): number | undefined {
	if (!dateString) return undefined;

	const [year, month, day] = dateString.split("-").map(Number);
	if (!year || !month || !day) return undefined;

	const time = timeSource ? new Date(timeSource) : undefined;
	return new Date(
		year,
		month - 1,
		day,
		time ? time.getHours() : 0,
		time ? time.getMinutes() : 0,
		time ? time.getSeconds() : 0,
		time ? time.getMilliseconds() : 0
	).getTime();
}
