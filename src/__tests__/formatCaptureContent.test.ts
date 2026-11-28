import { formatCaptureContent } from "@/utils/file/file-operations";

describe("formatCaptureContent", () => {
	test("prefixes every non-empty line with the default task prefix", () => {
		expect(formatCaptureContent("Buy milk\n\nCall mom", {})).toBe(
			"- [ ] Buy milk\n\n- [ ] Call mom",
		);
	});

	test("uses the configured task prefix", () => {
		expect(
			formatCaptureContent("Buy milk", {
				autoAddTaskPrefix: true,
				taskPrefix: "- [/]",
			}),
		).toBe("- [/] Buy milk");
	});

	test("leaves content that already starts with a task or list marker", () => {
		expect(formatCaptureContent("- [x] Done", {})).toBe("- [x] Done");
		expect(formatCaptureContent("- item", {})).toBe("- item");
	});

	test("returns raw content when auto-add task prefix is disabled", () => {
		expect(
			formatCaptureContent("Just a note", { autoAddTaskPrefix: false }),
		).toBe("Just a note");
	});
});
