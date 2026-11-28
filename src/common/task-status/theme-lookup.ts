import * as taskStatusModule from "./index";
import type { StatusCollection } from "./StatusCollections";

/**
 * Find the `<theme>SupportedStatuses()` function for a theme name listed in
 * `allStatusCollections` (e.g. "LYTMode" → `lytModeSupportedStatuses`).
 *
 * The match is case-insensitive because the export names don't follow one
 * casing rule (`anuppuccinSupportedStatuses`, `lytModeSupportedStatuses`).
 */
export function getThemeStatusCollection(
	theme: string,
): (() => StatusCollection) | undefined {
	const wanted = `${theme}SupportedStatuses`.toLowerCase();
	for (const [name, value] of Object.entries(taskStatusModule)) {
		if (name.toLowerCase() === wanted && typeof value === "function") {
			return value;
		}
	}
	return undefined;
}
