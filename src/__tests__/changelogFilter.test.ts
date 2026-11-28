import { toUserFacingChangelog } from "../utils/changelog-filter";

const md = [
	"## [10.0.0](https://example.com/compare/9.13.1...10.0.0) (2026-11-28)",
	"",
	"### Features",
	"",
	"* **calendar:** add Google/Outlook Calendar OAuth integration ([cfa4671](https://example.com/c/cfa4671))",
	"  - Add CalendarAuthManager with PKCE OAuth 2.0 flow",
	"* add something without a scope ([1234567](https://example.com/c/1234567))",
	"",
	"### Bug Fixes",
	"",
	"* **recurrence:** skip weekends for \"every weekday\" tasks ([aaaaaaa](https://example.com/c/aaaaaaa))",
	"  - Weekday recurrence was computed from the wrong anchor",
	"* **lint:** use the u flag for emoji character classes ([bbbbbbb](https://example.com/c/bbbbbbb))",
	"* **release:** correct require path in beta-continue config ([ccccccc](https://example.com/c/ccccccc))",
	"",
	"### Refactors",
	"",
	"* **lint:** replace explicit any in utils ([ddddddd](https://example.com/c/ddddddd))",
	"",
	"### Tests",
	"",
	"* **dataflow:** add integration fixtures ([eeeeeee](https://example.com/c/eeeeeee))",
	"",
	"## [9.14.0-beta.6](https://example.com/compare/9.14.0-beta.5...9.14.0-beta.6) (2026-11-06)",
	"",
	"### Chores",
	"",
	"* add lint scripts, pin eslint f9a38aa",
	"",
	"### Styles",
	"",
	"* apply eslint --fix e30638d",
	"",
	"## [9.9.0-beta.0](https://example.com/compare/9.8.14...9.9.0-beta.0) (2025-09-24)",
	"",
	"### ⚠ BREAKING CHANGES",
	"",
	"* **projects:** FluentFilterPanel component removed",
	"",
	"### Performance",
	"",
	"* **index:** faster startup ([fffffff](https://example.com/c/fffffff))",
].join("\n");

describe("toUserFacingChangelog", () => {
	const out = toUserFacingChangelog(md);

	it("keeps features and bug fixes with their version headings", () => {
		expect(out).toContain("## [10.0.0]");
		expect(out).toContain("### Features");
		expect(out).toContain("add Google/Outlook Calendar OAuth integration");
		expect(out).toContain("add something without a scope");
		expect(out).toContain("### Bug Fixes");
		expect(out).toContain('skip weekends for "every weekday" tasks');
	});

	it("drops development groups and development scopes", () => {
		expect(out).not.toContain("### Refactors");
		expect(out).not.toContain("### Tests");
		expect(out).not.toContain("use the u flag");
		expect(out).not.toContain("correct require path");
		expect(out).not.toContain("replace explicit any");
	});

	it("drops commit-body detail lines", () => {
		expect(out).not.toContain("PKCE OAuth 2.0 flow");
		expect(out).not.toContain("wrong anchor");
	});

	it("drops versions with nothing user-facing", () => {
		expect(out).not.toContain("9.14.0-beta.6");
	});

	it("keeps breaking changes but not other groups such as Performance", () => {
		expect(out).toContain("## [9.9.0-beta.0]");
		expect(out).toContain("### ⚠ BREAKING CHANGES");
		expect(out).toContain("FluentFilterPanel component removed");
		expect(out).not.toContain("faster startup");
	});

	it("returns an empty string when nothing is user-facing", () => {
		expect(toUserFacingChangelog("## [1.0.1] (2026-01-01)\n\n### Chores\n\n* bump")).toBe("");
	});
});
