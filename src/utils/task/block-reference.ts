/**
 * Helpers for the Obsidian block reference (`^block-id`) that can end a task line.
 *
 * Every writer that adds or rewrites metadata on a task line must keep the block
 * reference as the last token of the line, otherwise links/embeds to the task break.
 */

/**
 * Trailing block reference: optional whitespace, `^id` (letters, numbers, `-`, `_`),
 * optional trailing whitespace, end of line.
 */
const TRAILING_BLOCK_REFERENCE_REGEX = /\s*(\^[A-Za-z0-9_-]+)\s*$/;

export interface BlockReferenceInfo {
	/** The block id including the caret, e.g. `^task-123` */
	blockId: string;
	/** Index where the block reference (including its leading whitespace) starts */
	index: number;
	/** Length of the matched block reference including surrounding whitespace */
	length: number;
	/** The full matched text including surrounding whitespace */
	fullMatch: string;
}

/**
 * Detects a block reference at the end of a line.
 * @param text The line text to check
 * @returns Block reference info or null if the line doesn't end with one
 */
export function detectBlockReference(text: string): BlockReferenceInfo | null {
	const match = text.match(TRAILING_BLOCK_REFERENCE_REGEX);

	if (match && match.index !== undefined) {
		return {
			blockId: match[1],
			index: match.index,
			length: match[0].length,
			fullMatch: match[0],
		};
	}

	return null;
}

/**
 * Splits a line into the part that metadata may be written to and the trailing
 * block reference (with its surrounding whitespace) that must stay at the end.
 * `body + suffix` always equals the original text.
 */
export function splitTrailingBlockReference(text: string): {
	body: string;
	suffix: string;
} {
	const blockRef = detectBlockReference(text);
	if (!blockRef) {
		return { body: text, suffix: "" };
	}
	return {
		body: text.slice(0, blockRef.index),
		suffix: text.slice(blockRef.index),
	};
}
