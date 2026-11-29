/**
 * The desktop quick capture window sends "- [ ] text"; the write API adds its
 * own "- [ ] ", so the first line's marker must be split off first.
 */
import { splitCapturedTaskLine } from "@/utils/task/captured-task-line";

describe("splitCapturedTaskLine", () => {
	it("strips the task marker the capture window adds", () => {
		expect(splitCapturedTaskLine("- [ ] Buy milk")).toEqual({
			content: "Buy milk",
			completed: false,
		});
	});

	it("leaves text without a marker unchanged", () => {
		expect(splitCapturedTaskLine("Buy milk")).toEqual({
			content: "Buy milk",
			completed: false,
		});
		expect(splitCapturedTaskLine("-not a list item")).toEqual({
			content: "-not a list item",
			completed: false,
		});
	});

	it("strips plain list markers and numbered items", () => {
		expect(splitCapturedTaskLine("* Buy milk").content).toBe("Buy milk");
		expect(splitCapturedTaskLine("+ Buy milk").content).toBe("Buy milk");
		expect(splitCapturedTaskLine("1. Buy milk").content).toBe("Buy milk");
		expect(splitCapturedTaskLine("2) Buy milk").content).toBe("Buy milk");
	});

	it("reports a checked box as completed", () => {
		expect(splitCapturedTaskLine("- [x] Done already")).toEqual({
			content: "Done already",
			completed: true,
		});
		expect(splitCapturedTaskLine("- [X] Done already").completed).toBe(true);
		expect(splitCapturedTaskLine("- [/] In progress")).toEqual({
			content: "In progress",
			completed: false,
		});
	});

	it("only touches the first line of multi-line captures", () => {
		expect(splitCapturedTaskLine("- [ ] First\n- [ ] Second")).toEqual({
			content: "First\n- [ ] Second",
			completed: false,
		});
	});

	it("returns empty content for a bare marker", () => {
		expect(splitCapturedTaskLine("- [ ] ").content).toBe("");
		expect(splitCapturedTaskLine("- [ ]").content).toBe("");
	});
});
