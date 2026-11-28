/**
 * @jest-environment node
 */
import * as fs from "fs";
import * as path from "path";
import * as sass from "sass";
import { getStatusIcon } from "../icon";
import type { TaskStatusCategory } from "../managers/icon-manager";

// The Task Genius icon rules used to be generated at runtime into an injected
// <style> element; they now ship in styles.css. These checks keep the static
// rules what the generator produced from getStatusIcon().

const SRC = path.resolve(__dirname, "..");
const STYLESHEET = path.join(SRC, "styles/task-genius-icons.scss");

// The generator's fill colour extraction and data URI encoding, verbatim.
function extractFillColor(svgString: string): string {
	const pathFillMatch = svgString.match(/<path[^>]*fill="([^"]+)"/);
	if (
		pathFillMatch &&
		pathFillMatch[1] &&
		pathFillMatch[1] !== "none" &&
		pathFillMatch[1] !== "currentColor"
	) {
		return pathFillMatch[1];
	}
	const pathStrokeMatch = svgString.match(/<path[^>]*stroke="([^"]+)"/);
	if (
		pathStrokeMatch &&
		pathStrokeMatch[1] &&
		pathStrokeMatch[1] !== "none" &&
		pathStrokeMatch[1] !== "currentColor"
	) {
		return pathStrokeMatch[1];
	}
	const fillMatch = svgString.match(/fill="([^"]+)"/);
	if (
		fillMatch &&
		fillMatch[1] &&
		fillMatch[1] !== "none" &&
		fillMatch[1] !== "currentColor"
	) {
		return fillMatch[1];
	}
	return "var(--text-accent)";
}

function encodeSvgForCSS(svgString: string): string {
	const cleanSvg = svgString.replace(/\s+/g, " ").trim();
	const encoded = cleanSvg
		.replace(/"/g, "'")
		.replace(/</g, "%3C")
		.replace(/>/g, "%3E")
		.replace(/#/g, "%23")
		.replace(/ /g, "%20");
	return `data:image/svg+xml,${encoded}`;
}

interface CssRule {
	selector: string;
	declarations: Record<string, string>;
}

/** The innermost rules of the compiled CSS (those inside @media included). */
function parseRules(css: string): CssRule[] {
	const rules: CssRule[] = [];
	const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
	let match: RegExpExecArray | null;
	while ((match = rulePattern.exec(css)) !== null) {
		const declarations: Record<string, string> = {};
		for (const declaration of match[2].split(/;\s*(?=[-\w]+\s*:)/)) {
			const colon = declaration.indexOf(":");
			if (colon > 0) {
				declarations[declaration.slice(0, colon).trim()] = declaration
					.slice(colon + 1)
					.replace(/;\s*$/, "")
					.trim();
			}
		}
		rules.push({
			selector: match[1].replace(/^[\s\S]*\{/, "").trim(),
			declarations,
		});
	}
	return rules;
}

const css = sass.compile(STYLESHEET).css;
const rules = parseRules(css);

function rule(selector: string): Record<string, string> {
	const found = rules.find((r) => r.selector === selector);
	if (!found) {
		throw new Error(`No rule for ${selector}`);
	}
	return found.declarations;
}

const checkbox = (status: TaskStatusCategory) =>
	`body.task-genius-checkbox input[type=checkbox][data-tg-status=${status}]`;

describe("Task Genius icon styles", () => {
	const alwaysShown: TaskStatusCategory[] = [
		"notStarted",
		"inProgress",
		"planned",
		"abandoned",
	];

	for (const status of alwaysShown) {
		it(`shows the ${status} icon whether or not the checkbox is checked`, () => {
			const svg = getStatusIcon(status);
			const color = extractFillColor(svg);

			expect(rule(checkbox(status))).toMatchObject({
				"--checkbox-color": color,
				"--checkbox-color-hover": color,
				"background-color": "unset",
				border: "none",
			});
			expect(rule(`${checkbox(status)}::after`)).toMatchObject({
				content: '""',
				position: "absolute",
				"-webkit-mask-image": `url("${encodeSvgForCSS(svg)}")`,
				"background-color": color,
			});
			expect(rule(`${checkbox(status)}:hover::after`)).toEqual({
				filter: "brightness(0.75)",
			});
		});
	}

	it("shows the completed icon only once the checkbox is checked", () => {
		const svg = getStatusIcon("completed");
		const color = extractFillColor(svg);

		expect(rule(`${checkbox("completed")}:checked`)).toMatchObject({
			"--checkbox-color": color,
			"background-color": "unset",
		});
		expect(rule(`${checkbox("completed")}:checked::after`)).toMatchObject({
			"-webkit-mask-image": `url("${encodeSvgForCSS(svg)}")`,
			"background-color": color,
		});
		expect(
			rules.some((r) => r.selector === `${checkbox("completed")}::after`),
		).toBe(false);
	});

	// #455: the completed icon only set its mask and colour and relied on
	// Obsidian's checked-marker box, so themes that restyle or hide that
	// marker left a transparent box with just their own checkmark.
	it("draws the completed icon in a box of its own, like the other icons", () => {
		// The not started icon's box, without what differs between icons
		const box = { ...rule(`${checkbox("notStarted")}::after`) };
		delete box["-webkit-mask-image"];
		delete box["background-color"];

		expect(box).toMatchObject({
			content: '""',
			position: "absolute",
			display: "block",
			width: "var(--checkbox-size)",
			height: "var(--checkbox-size)",
		});
		expect(rule(`${checkbox("completed")}:checked::after`)).toMatchObject(
			box,
		);
	});
});

describe("Task Genius icon manager source", () => {
	it("loads its CSS from styles.css instead of creating style elements", () => {
		const source = fs.readFileSync(
			path.join(SRC, "managers/icon-manager.ts"),
			"utf8",
		);

		expect(source).toContain('import "../styles/task-genius-icons.scss";');
		expect(source).not.toMatch(
			/create(?:Element|El)\(\s*["'`](?:style|link)["'`]/,
		);
		expect(source).not.toMatch(
			/adoptedStyleSheets|CSSStyleSheet|insertRule|document\.head/,
		);
	});
});
