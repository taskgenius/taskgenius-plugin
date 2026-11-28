/**
 * When the plugin loads, it shows the changelog after an update, stays quiet
 * on a fresh install (only recording the version), and respects the toggle.
 */
import {
	extractVersionSection,
	getChangelogStartupAction,
	isBetaVersion,
} from "../utils/changelog-startup";

describe("extractVersionSection", () => {
	const md = [
		"## [10.0.1](https://example.com/compare/10.0.0...10.0.1) (2026-12-01)",
		"",
		"### Bug Fixes",
		"* fix one",
		"",
		"## [10.0.0](https://example.com/compare/9.13.1...10.0.0) (2026-11-28)",
		"",
		"### Features",
		"* feature",
		"",
		"## [9.13.1](https://example.com/compare/9.13.0...9.13.1) (2025-12-11)",
	].join("\n");

	it("returns the section of the given version", () => {
		const section = extractVersionSection(md, "10.0.0");
		expect(section.startsWith("## [10.0.0]")).toBe(true);
		expect(section).toContain("* feature");
		expect(section).not.toContain("9.13.1]");
	});

	it("does not match a longer version with the same prefix", () => {
		expect(extractVersionSection(md, "10.0").startsWith("## [10.0.1]")).toBe(true);
	});

	it("falls back to the newest section", () => {
		expect(extractVersionSection(md, "11.0.0").startsWith("## [10.0.1]")).toBe(true);
	});

	it("returns plain text unchanged when there are no sections", () => {
		expect(extractVersionSection("  just text  ", "10.0.0")).toBe("just text");
	});
});

describe("getChangelogStartupAction", () => {
	it("shows the changelog after an update", () => {
		expect(getChangelogStartupAction({ enabled: true, lastVersion: "9.13.1" }, "10.0.0")).toBe("show");
	});

	it("does nothing when the version has not changed", () => {
		expect(getChangelogStartupAction({ enabled: true, lastVersion: "10.0.0" }, "10.0.0")).toBe("none");
	});

	it("respects 'Show changelog after plugin updates' being off", () => {
		expect(getChangelogStartupAction({ enabled: false, lastVersion: "9.13.1" }, "10.0.0")).toBe("none");
	});

	it("only records the version on a fresh install", () => {
		expect(getChangelogStartupAction({ enabled: true, lastVersion: "" }, "10.0.0")).toBe("record");
		expect(getChangelogStartupAction({ enabled: false }, "10.0.0")).toBe("record");
		expect(getChangelogStartupAction(undefined, "10.0.0")).toBe("record");
	});

	it("does nothing without a manifest version", () => {
		expect(getChangelogStartupAction({ enabled: true, lastVersion: "9.13.1" }, undefined)).toBe("none");
	});
});

describe("isBetaVersion", () => {
	it("detects beta versions", () => {
		expect(isBetaVersion("9.14.0-beta.6")).toBe(true);
		expect(isBetaVersion("10.0.0")).toBe(false);
	});
});
