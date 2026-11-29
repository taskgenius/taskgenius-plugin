/**
 * Reward Catalog parsing utilities.
 *
 * The reward shop editor stores each reward/wish as a line of text.
 * Expected reward line format:
 *   <name> -<price> | <stock>
 *   e.g. "Tea -20 | 3"
 *
 * Wishes are represented by a negative price (e.g. "Trip -100").
 * Lines that do not match the pattern are treated as plain wishes
 * (free‑form text) and must not cause parsing errors.
 *
 * This module provides two exported helpers:
 *   - readRow(line): safely parses a single line into a structured object.
 *   - parseRewardCatalog(originalLines, editedLines): builds a list of
 *     reward/wish objects for the edited content while ensuring that
 *     metadata from deleted rewards is **not** transferred to new rows.
 *
 * The implementation avoids the previous positional fallback that caused
 * deleted reward metadata to be incorrectly attached to unrelated new rows.
 * Instead, each edited line is parsed independently; if it matches the
 * reward pattern we generate a fresh ID, otherwise we treat it as a wish.
 */

export type ParsedRow = {
	/** Unique identifier generated for each row (reward or wish). */
	id: string;
	/** Display name of the reward or wish. */
	name: string;
	/** Numeric price; negative values indicate wishes. */
	price?: number;
	/** Stock count for rewards; undefined for wishes. */
	stock?: number;
	/** True if the row represents a wish (price < 0 or unparsable). */
	isWish: boolean;
};

/**
 * Safely parses a single line from the reward catalog.
 *
 * Returns a ParsedRow object. If the line does not conform to the expected
 * reward pattern, it is treated as a wish with `isWish: true` and no price.
 *
 * @param line Raw line from the catalog file.
 */
export function readRow(line: string): ParsedRow {
	const trimmed = line.trim();

	// Reward pattern: name -price | stock
	// Price may be negative (wish) but we still capture it.
	const rewardRegex = /^(.+?)\s*-\s*(-?\d+)(?:\s*\|\s*(\d+))?\s*$/;
	const match = trimmed.match(rewardRegex);

	if (match) {
		const name = match[1].trim();
		const price = parseInt(match[2], 10);
		const stock = match[3] !== undefined ? parseInt(match[3], 10) : undefined;
		const isWish = price < 0;

		return {
			id: `reward-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
			name,
			price,
			stock,
			isWish,
		};
	}

	// Fallback: treat the whole line as a wish (free‑form text)
	return {
		id: `wish-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
		name: trimmed,
		isWish: true,
	};
}

/**
 * Parses the edited reward catalog while preserving metadata only for rows
 * that remain unchanged. Deleted rewards never donate their metadata to new
 * rows.
 *
 * @param originalLines The lines as they existed before editing.
 * @param editedLines   The lines after the user edited the file.
 * @returns Array of ParsedRow objects representing the new catalog.
 */
export function parseRewardCatalog(
	originalLines: string[],
	editedLines: string[]
): ParsedRow[] {
	// Build a map of exact original lines to their parsed rows.
	const originalMap = new Map<string, ParsedRow>();
	for (const line of originalLines) {
		const parsed = readRow(line);
		originalMap.set(line, parsed);
	}

	const result: ParsedRow[] = [];

	for (const line of editedLines) {
		// If the edited line exactly matches an original line, keep its ID.
		if (originalMap.has(line)) {
			const existing = originalMap.get(line)!;
			// Preserve the original ID to keep metadata (if any) intact.
			result.push({ ...existing });
			// Remove to avoid duplicate handling.
			originalMap.delete(line);
		} else {
			// New or modified line – parse fresh; generate a new ID.
			const parsed = readRow(line);
			result.push(parsed);
		}
	}

	// Any remaining entries in originalMap are deletions; they are simply omitted.
	return result;
}