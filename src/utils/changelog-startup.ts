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
