/**
 * @jest-environment node
 */
import * as path from "path";
import * as sass from "sass";

// #411: text on Gantt bars and calendar events must contrast with them in
// both themes. These rules are CSS only, so check the compiled stylesheets.

const STYLES = path.resolve(__dirname, "../styles");

/** The declarations of every rule whose selector list contains `selector`. */
function declarationsOf(file: string, selector: string): Record<string, string> {
	const css = sass
		.compile(path.join(STYLES, file))
		.css.replace(/\/\*[\s\S]*?\*\//g, "");
	const declarations: Record<string, string> = {};
	const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
	let match: RegExpExecArray | null;
	while ((match = rulePattern.exec(css)) !== null) {
		const selectors = match[1].split(",").map((s) => s.trim());
		if (!selectors.includes(selector)) continue;
		for (const declaration of match[2].split(";")) {
			const colon = declaration.indexOf(":");
			if (colon > 0) {
				declarations[declaration.slice(0, colon).trim()] = declaration
					.slice(colon + 1)
					.trim();
			}
		}
	}
	return declarations;
}

// The colours Obsidian gives markdown inside a rendered label or title
const MARKDOWN_COLOR_VARIABLES = [
	"--bold-color",
	"--italic-color",
	"--link-color",
	"--link-unresolved-color",
	"--link-external-color",
	"--tag-color",
];

describe("label contrast on coloured bars and events (#411)", () => {
	it("colours Gantt labels drawn beside narrow bars", () => {
		// SVG text without a fill is black, unreadable on the dark theme
		expect(
			declarationsOf("gantt/gantt.scss", ".gantt-task-label-external"),
		).toMatchObject({ fill: "var(--text-normal)" });
	});

	const onAccent: Array<[string, string]> = [
		["gantt/gantt.scss", ".gantt-task-label-markdown"],
		["calendar/view.scss", ".full-calendar-container .calendar-event"],
	];

	for (const [file, selector] of onAccent) {
		it(`draws all markdown of ${selector} in the on-accent colour`, () => {
			const declarations = declarationsOf(file, selector);

			expect(declarations.color).toBe("var(--text-on-accent)");
			for (const variable of MARKDOWN_COLOR_VARIABLES) {
				expect(declarations[variable]).toBe("var(--text-on-accent)");
			}
		});
	}
});
