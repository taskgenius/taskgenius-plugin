/**
 * Issue #500 — "Failed to load tasks: s.metadata.project.trim is not a function".
 *
 * Frontmatter project values are not always strings (`project: 2024`,
 * `project: [Alpha]`, `project: [[Link]]`), and tasks persisted by older
 * versions keep such values in the cache. Every task entering the repository
 * must carry `metadata.project` / `tgProject.name` as a trimmed string (or
 * nothing), whatever path it arrives through.
 */

import { buildOrchestrator } from "./_fixtures/buildOrchestrator";
import { applyAdvancedFilter } from "@/utils/task/task-filter-utils";
import { getEffectiveProject } from "@/utils/task/task-operations";
import type { Task } from "@/types/task";

function makeTask(
	id: string,
	filePath: string,
	metadata: Record<string, any>,
): Task {
	return {
		id,
		content: `task ${id}`,
		filePath,
		line: 0,
		completed: false,
		status: " ",
		originalMarkdown: `- [ ] task ${id}`,
		metadata: { tags: [], children: [], ...metadata },
	} as Task;
}

const projectFilter = {
	rootCondition: "all" as const,
	filterGroups: [
		{
			id: "g1",
			groupCondition: "all" as const,
			filters: [
				{ id: "f1", property: "project", condition: "contains", value: "a" },
			],
		},
	],
};

describe("Repository project normalisation (#500)", () => {
	it("normalises project values of tasks stored through updateFile/updateBatch", async () => {
		const fx = await buildOrchestrator({ files: { "a.md": "", "b.md": "" } });
		const repo: any = (fx.orchestrator as any).repository;
		try {
			await repo.updateFile("a.md", [
				makeTask("a1", "a.md", { project: ["Alpha"] }),
				makeTask("a2", "a.md", { project: 2024 }),
				makeTask("a3", "a.md", { project: "  Gamma  " }),
				makeTask("a4", "a.md", {
					project: null,
					tgProject: { type: "metadata", name: 7, readonly: true },
				}),
			]);
			await repo.updateBatch(
				new Map([["b.md", [makeTask("b1", "b.md", { project: [["Beta"]] })]]]),
			);

			const tasks: Task[] = await repo.all();
			const byId = new Map(tasks.map((t) => [t.id, t]));
			expect(byId.get("a1")!.metadata.project).toBe("Alpha");
			expect(byId.get("a2")!.metadata.project).toBe("2024");
			expect(byId.get("a3")!.metadata.project).toBe("Gamma");
			expect(byId.get("a4")!.metadata.project).toBeUndefined();
			expect(byId.get("a4")!.metadata.tgProject?.name).toBe("7");
			expect(byId.get("b1")!.metadata.project).toBe("Beta");

			// Consumers that treat project as a string no longer throw
			for (const task of tasks) {
				expect(() => applyAdvancedFilter(task, projectFilter)).not.toThrow();
				expect(() => getEffectiveProject(task)).not.toThrow();
			}

			// The project index is keyed by the normalised name
			const alpha: Task[] = await repo.byProject("Alpha");
			expect(alpha.map((t) => t.id)).toEqual(["a1"]);

			// The augmented cache is normalised as well
			const stored = await repo.storage.loadAugmented("a.md");
			expect(stored.data[0].metadata.project).toBe("Alpha");
		} finally {
			await fx.dispose();
		}
	});

	it("normalises file tasks and single-task updates", async () => {
		const fx = await buildOrchestrator({ files: { "c.md": "" } });
		const repo: any = (fx.orchestrator as any).repository;
		try {
			await repo.updateFileTask(
				makeTask("file-source:c.md", "c.md", { project: ["Delta"] }),
			);
			await repo.updateFile("c.md", [makeTask("c1", "c.md", {})]);
			await repo.updateSingleTask(
				makeTask("c1", "c.md", { project: 42 }),
			);

			const tasks: Task[] = await repo.all();
			const byId = new Map(tasks.map((t) => [t.id, t]));
			expect(byId.get("file-source:c.md")!.metadata.project).toBe("Delta");
			expect(byId.get("c1")!.metadata.project).toBe("42");
		} finally {
			await fx.dispose();
		}
	});

	it("normalises tasks restored from a cache written by an older version", async () => {
		const fx = await buildOrchestrator({ files: { "d.md": "" } });
		const repo: any = (fx.orchestrator as any).repository;
		try {
			// Simulate a persisted snapshot/file-task cache that still holds
			// non-string project values (written before values were normalised).
			const legacyTask = makeTask("d1", "d.md", { project: ["Epsilon"] });
			const snapshot = await repo.indexer.getIndexSnapshot();
			snapshot.tasks.set(legacyTask.id, legacyTask);
			snapshot.files.set("d.md", new Set([legacyTask.id]));
			snapshot.projects.set(legacyTask.metadata.project, new Set(["d1"]));
			await repo.storage.storeConsolidated(snapshot);
			await repo.storage.storeFileTasks(
				new Map([
					[
						"e.md",
						makeTask("file-source:e.md", "e.md", { project: 3 }),
					],
				]),
			);

			await repo.indexer.clearIndex();
			await repo.initialize();

			const tasks: Task[] = await repo.all();
			const byId = new Map(tasks.map((t) => [t.id, t]));
			expect(byId.get("d1")!.metadata.project).toBe("Epsilon");
			expect(byId.get("file-source:e.md")!.metadata.project).toBe("3");
			const epsilon: Task[] = await repo.byProject("Epsilon");
			expect(epsilon.map((t) => t.id)).toEqual(["d1"]);
		} finally {
			await fx.dispose();
		}
	});
});
