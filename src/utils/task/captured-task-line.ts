/**
 * Split the list marker and checkbox off the first line of captured task text.
 *
 * The desktop quick capture window turns every line of its input into a task
 * line ("- [ ] …"), but WriteAPI.createTask and createTaskInDailyNote add the
 * "- [ ] " prefix themselves, so the saved task started with two checkboxes.
 * Strip the first line's marker and let the write API add it. A checked box
 * ("[x]") is reported as `completed`; other status marks fall back to an open
 * task. Later lines are left alone and stay separate task lines.
 */
export function splitCapturedTaskLine(content: string): {
	content: string;
	completed: boolean;
} {
	const match = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[(.)\]\s*)?/.exec(content);
	if (!match) {
		return { content, completed: false };
	}
	return {
		content: content.slice(match[0].length),
		completed: match[1] === "x" || match[1] === "X",
	};
}
