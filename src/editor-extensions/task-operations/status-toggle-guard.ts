import { Transaction } from "@codemirror/state";

/**
 * User events that bring new text into the document: clipboard paste,
 * drag-and-drop and IME composition. A task mark that changes inside such a
 * transaction was inserted or typed, not toggled, so the status automations
 * (status cycling, auto dates, parent updates, completion events) skip it.
 * Changing the document in the middle of a composition also breaks the IME.
 */
const CONTENT_INSERTION_EVENTS = [
	"input.paste",
	"input.drop",
	"move.drop",
	"input.type.compose",
];

export function isContentInsertion(tr: Transaction): boolean {
	return CONTENT_INSERTION_EVENTS.some((event) => tr.isUserEvent(event));
}

const TASK_PREFIX_REGEX = /^\s*([-*+]|\d+\.)\s+\[(.)]/;

/**
 * Whether a change rewrites the status mark of a task line: the replaced
 * range covers the old mark, and the line is still a task with a different
 * mark. Edits that only span or touch the checkbox keep the mark and are not
 * status toggles, e.g. a plugin rewriting the whole line to capitalize its
 * first letter, or a link dropped or pasted right after `[ ]`.
 */
export function changeReplacesTaskMark(
	oldLine: { from: number; text: string },
	newLineText: string,
	fromA: number,
	toA: number,
): boolean {
	const oldMatch = oldLine.text.match(TASK_PREFIX_REGEX);
	const newMatch = newLineText.match(TASK_PREFIX_REGEX);
	if (!oldMatch || !newMatch || oldMatch[2] === newMatch[2]) {
		return false;
	}
	// The mark is the character right before the closing bracket of the prefix
	const oldMarkPos = oldLine.from + oldMatch[0].length - 2;
	return fromA <= oldMarkPos && toA > oldMarkPos;
}
