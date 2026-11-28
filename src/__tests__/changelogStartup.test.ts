/**
 * When the plugin loads, it shows the changelog after an update, stays quiet
 * on a fresh install (only recording the version), and respects the toggle.
 */
import {
	getChangelogStartupAction,
	isBetaVersion,
} from "../utils/changelog-startup";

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
