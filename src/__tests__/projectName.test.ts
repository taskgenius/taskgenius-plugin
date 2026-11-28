import {
	normalizeProjectName,
	normalizeTaskProject,
	toProjectTagValue,
} from "../utils/task/project-name";
import type { Task } from "../types/task";

function makeTask(metadata: Record<string, any>): Task {
	return {
		id: "t1",
		content: "Task",
		filePath: "a.md",
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: "- [ ] Task",
		metadata: { tags: [], children: [], ...metadata },
	} as Task;
}

describe("normalizeProjectName", () => {
	it("trims strings and rejects blank ones", () => {
		expect(normalizeProjectName("  Alpha  ")).toBe("Alpha");
		expect(normalizeProjectName("Work/Sub Project")).toBe(
			"Work/Sub Project",
		);
		expect(normalizeProjectName("   ")).toBeUndefined();
		expect(normalizeProjectName("")).toBeUndefined();
	});

	it("stringifies finite numbers", () => {
		expect(normalizeProjectName(2024)).toBe("2024");
		expect(normalizeProjectName(0)).toBe("0");
		expect(normalizeProjectName(NaN)).toBeUndefined();
		expect(normalizeProjectName(Infinity)).toBeUndefined();
	});

	it("uses the first usable entry of an array", () => {
		expect(normalizeProjectName(["Alpha", "Beta"])).toBe("Alpha");
		expect(normalizeProjectName(["", null, " Beta "])).toBe("Beta");
		// YAML `project: [[My Project]]` parses as a nested array
		expect(normalizeProjectName([["My Project"]])).toBe("My Project");
		expect(normalizeProjectName([])).toBeUndefined();
	});

	it("rejects booleans, null, undefined and objects", () => {
		expect(normalizeProjectName(true)).toBeUndefined();
		expect(normalizeProjectName(false)).toBeUndefined();
		expect(normalizeProjectName(null)).toBeUndefined();
		expect(normalizeProjectName(undefined)).toBeUndefined();
		expect(normalizeProjectName({ name: "x" })).toBeUndefined();
	});
});

describe("normalizeTaskProject", () => {
	it("returns the same task when nothing needs normalising", () => {
		const task = makeTask({
			project: "Alpha",
			tgProject: { type: "path", name: "Beta", readonly: true },
		});
		expect(normalizeTaskProject(task)).toBe(task);

		const noProject = makeTask({});
		expect(normalizeTaskProject(noProject)).toBe(noProject);
	});

	it("normalises non-string project values without mutating the input", () => {
		const task = makeTask({ project: ["Alpha"] });
		const result = normalizeTaskProject(task);
		expect(result).not.toBe(task);
		expect(result.metadata.project).toBe("Alpha");
		expect(task.metadata.project).toEqual(["Alpha"]);

		expect(normalizeTaskProject(makeTask({ project: 7 })).metadata.project).toBe(
			"7",
		);
		expect(
			normalizeTaskProject(makeTask({ project: "  Gamma " })).metadata
				.project,
		).toBe("Gamma");
	});

	it("removes unusable project values", () => {
		for (const value of [null, "", "  ", true, {}]) {
			const result = normalizeTaskProject(makeTask({ project: value }));
			expect("project" in result.metadata).toBe(false);
		}
	});

	it("normalises tgProject.name and drops tgProject without a usable name", () => {
		const coerced = normalizeTaskProject(
			makeTask({ tgProject: { type: "metadata", name: 42 } }),
		);
		expect(coerced.metadata.tgProject).toEqual({
			type: "metadata",
			name: "42",
		});

		const dropped = normalizeTaskProject(
			makeTask({ tgProject: { type: "metadata", name: null } }),
		);
		expect(dropped.metadata.tgProject).toBeUndefined();
	});
});

describe("toProjectTagValue", () => {
	it("matches the tasks-format tag written for a project", () => {
		expect(toProjectTagValue("My Project Name")).toBe("My-Project-Name");
		expect(toProjectTagValue("  Work /  Sub  Project ")).toBe(
			"Work-/-Sub-Project",
		);
		expect(toProjectTagValue("Already-Dashed")).toBe("Already-Dashed");
	});
});
