/**
 * CHANGELOG.md is generated from every conventional commit, so a release
 * section also lists refactors, lint cleanups, tests, docs and release
 * tooling. In the plugin we only show what users notice.
 */

/** `### …` groups shown to users (matched case-insensitively). */
const USER_FACING_GROUPS = [/^features?$/i, /^bug fixes$/i, /breaking changes/i];

/** Commit scopes that describe development work, never user-visible changes. */
const DEVELOPMENT_SCOPES = new Set([
	"lint",
	"eslint",
	"release",
	"ci",
	"build",
	"deps",
	"deps-dev",
	"test",
	"tests",
	"docs",
	"doc",
	"i18n",
	"chore",
	"refactor",
]);

function isUserFacingGroup(title: string): boolean {
	return USER_FACING_GROUPS.some((re) => re.test(title.trim()));
}

function isDevelopmentEntry(line: string): boolean {
	const scope = line.match(/^\* \*\*([^*:]+):\*\*/)?.[1]?.trim().toLowerCase();
	return !!scope && DEVELOPMENT_SCOPES.has(scope);
}

/** Filter one `## version` section; returns "" when nothing user-facing is left. */
function filterSection(section: string): string {
	const lines = section.split(/\r?\n/);
	const heading = lines[0];
	const groups: { title: string; entries: string[] }[] = [];
	let current: { title: string; entries: string[] } | null = null;
	for (const line of lines.slice(1)) {
		const group = line.match(/^###\s+(.+)$/);
		if (group) {
			current = isUserFacingGroup(group[1]) ? { title: line, entries: [] } : null;
			if (current) groups.push(current);
			continue;
		}
		// Top-level entries only: indented lines are commit-body details.
		if (current && /^\* /.test(line) && !isDevelopmentEntry(line)) {
			current.entries.push(line);
		}
	}
	const kept = groups.filter((g) => g.entries.length > 0);
	if (kept.length === 0) return "";
	return [heading, ...kept.flatMap((g) => ["", g.title, "", ...g.entries])].join("\n");
}

/**
 * Keep only Features, Bug Fixes and breaking changes, without development
 * scopes (lint, release, tests, …) and without commit-body detail lines.
 * Version sections left empty are dropped; text before the first section is
 * kept as is.
 */
export function toUserFacingChangelog(markdown: string): string {
	const first = markdown.search(/^## /m);
	if (first < 0) return markdown.trim();
	const preamble = markdown.slice(0, first).trim();
	const sections = markdown.slice(first).match(/^## [\s\S]*?(?=^## |(?![\s\S]))/gm) ?? [];
	const kept = sections.map((s) => filterSection(s.trim())).filter(Boolean);
	return [preamble, ...kept].filter(Boolean).join("\n\n");
}
