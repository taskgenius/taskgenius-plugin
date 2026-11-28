/**
 * The `## ` section of a changelog that belongs to `version`
 * (headings look like `## [10.0.0](…) (2026-11-28)`), or the first section if
 * no heading names it.
 */
export function extractVersionSection(markdown: string, version: string): string {
	const sections = markdown.match(/^## [\s\S]*?(?=^## |(?![\s\S]))/gm) ?? [];
	if (sections.length === 0) return markdown.trim();
	const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const heading = new RegExp(`^## \\[?v?${escaped}(?![\\w.-])`);
	return (sections.find((s) => heading.test(s)) ?? sections[0]).trim();
}

/** Beta versions read their notes from CHANGELOG-BETA.md. */
export function isBetaVersion(version: string): boolean {
	return version.toLowerCase().includes("beta");
}

/**
 * What to do with the changelog when the plugin loads:
 * - "show": updated since the changelog was last shown, and it is enabled;
 * - "record": first run (no version recorded yet), so there is nothing to
 *   announce; just remember the version;
 * - "none": same version as last time, or the changelog is turned off.
 */
export function getChangelogStartupAction(
	changelog: { enabled?: boolean; lastVersion?: string } | undefined,
	version: string | undefined,
): "show" | "record" | "none" {
	if (!version) return "none";
	const lastVersion = changelog?.lastVersion ?? "";
	if (!lastVersion) return "record";
	if (lastVersion === version || !changelog?.enabled) return "none";
	return "show";
}
