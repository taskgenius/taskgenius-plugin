/**
 * Issue #466 — "Inconsistent Project Name Handling: Spaces vs Dashes".
 *
 * A file-detected project keeps its spaces ("My Project Name"), but the
 * tasks-format write path can only store it as a tag (`#project/My-Project-Name`).
 * When that tag is parsed back in the same file it must resolve to the same
 * project as the file's other tasks.
 */

import { MarkdownTaskParser } from "../dataflow/core/ConfigurableTaskParser";
import { Augmentor } from "../dataflow/augment/Augmentor";
import { getConfig } from "../common/task-parser-config";
import { getEffectiveProject } from "../utils/task/task-operations";
import { toProjectTagValue } from "../utils/task/project-name";
import { createMockPlugin } from "./mockUtils";
import type { TgProject } from "../types/task";

const FILE = "Projects/My Project Name.md";
const DETECTED: TgProject = {
	type: "metadata",
	name: "My Project Name",
	source: "project (filename)",
	readonly: true,
};

async function parseAndAugment(
	content: string,
	tgProject: TgProject | undefined = DETECTED,
) {
	const plugin = createMockPlugin({
		preferMetadataFormat: "tasks",
		projectTagPrefix: { tasks: "project", dataview: "project" },
		contextTagPrefix: { tasks: "@", dataview: "context" },
		areaTagPrefix: { tasks: "area", dataview: "area" },
	});
	const parser = new MarkdownTaskParser(getConfig("tasks", plugin));
	const rawTasks = parser.parseLegacy(content, FILE, {}, undefined, tgProject);
	return new Augmentor().merge({
		filePath: FILE,
		fileMeta: {},
		projectName: tgProject?.name,
		projectMeta: { tgProject },
		tasks: rawTasks,
	});
}

describe("project tag form vs detected project name (#466)", () => {
	it("resolves a written #project/ tag to the file's detected project", async () => {
		// The write path's tag for the detected project
		const tag = `#project/${toProjectTagValue(DETECTED.name)}`;
		expect(tag).toBe("#project/My-Project-Name");

		const tasks = await parseAndAugment(
			`- [ ] Edited in the plugin ${tag}\n- [ ] Untouched task\n`,
		);

		expect(tasks).toHaveLength(2);
		expect(tasks.map((t) => getEffectiveProject(t))).toEqual([
			"My Project Name",
			"My Project Name",
		]);
		expect(tasks[0].metadata.project).toBe("My Project Name");
	});

	it("handles nested project paths", async () => {
		const nested: TgProject = { ...DETECTED, name: "Work/My Sub Project" };
		const tasks = await parseAndAugment(
			"- [ ] Nested #project/Work/My-Sub-Project\n",
			nested,
		);
		expect(tasks[0].metadata.project).toBe("Work/My Sub Project");
	});

	it("keeps explicit projects that are not the detected project's tag form", async () => {
		const tasks = await parseAndAugment(
			"- [ ] Other #project/Other-Project\n- [ ] Lower #project/my-project-name\n",
		);
		expect(tasks[0].metadata.project).toBe("Other-Project");
		expect(tasks[1].metadata.project).toBe("my-project-name");
	});

	it("keeps dashed values written in a dataview field verbatim", async () => {
		const tasks = await parseAndAugment(
			"- [ ] Field [project:: My-Project-Name]\n",
		);
		expect(tasks[0].metadata.project).toBe("My-Project-Name");
	});

	it("leaves tag projects alone when the file has no detected project", async () => {
		const tasks = await parseAndAugment(
			"- [ ] Elsewhere #project/My-Project-Name\n",
			null as any,
		);
		expect(tasks[0].metadata.project).toBe("My-Project-Name");
	});
});
