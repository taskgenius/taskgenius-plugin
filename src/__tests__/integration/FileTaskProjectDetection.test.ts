/**
 * Issue #358 — path-based project mapping not applied to file tasks.
 *
 * With a path mapping `FOLDER_1 -> project_1`, a checkbox task in FOLDER_1
 * gets project_1, but a file recognised as a task (File Source, e.g. tagged
 * `#task`) in the same folder got no project.
 */

import { buildOrchestrator } from "./_fixtures/buildOrchestrator";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import { getEffectiveProject } from "@/utils/task/task-operations";
import type { Task } from "@/types/task";

const pathMappings = [
	{ pathPattern: "FOLDER_1", projectName: "project_1", enabled: true },
];

async function waitFor<T>(
	read: () => Promise<T | undefined>,
	timeoutMs = 2000,
): Promise<T | undefined> {
	const start = Date.now();
	while (Date.now() - start < timeoutMs) {
		const value = await read();
		if (value !== undefined) return value;
		await new Promise((r) => setTimeout(r, 10));
	}
	return undefined;
}

describe("File Source tasks and project detection (#358)", () => {
	it("assigns the path-mapped project to file tasks like inline tasks", async () => {
		const fx = await buildOrchestrator({
			files: {
				"FOLDER_1/My First Task.md": "#task\n",
				"FOLDER_1/Second File.md": "- [ ] checkbox task\n",
				"Elsewhere/Other Task.md": "#task\n",
			},
			settings: {
				fileSource: { ...DEFAULT_SETTINGS.fileSource, enabled: true },
				projectConfig: {
					...DEFAULT_SETTINGS.projectConfig,
					enableEnhancedProject: true,
					pathMappings,
				},
			} as any,
		});
		const orchestrator: any = fx.orchestrator;
		orchestrator.workerOrchestrator.setWorkersEnabled(false);
		orchestrator.updateProjectOptions({
			enhancedProjectEnabled: true,
			pathMappings,
		});
		const tagCache = {
			tags: [
				{
					tag: "#task",
					position: {
						start: { line: 0, col: 0, offset: 0 },
						end: { line: 0, col: 5, offset: 5 },
					},
				},
			],
		};
		fx.metadataCache.__set("FOLDER_1/My First Task.md", tagCache);
		fx.metadataCache.__set("Elsewhere/Other Task.md", tagCache);

		try {
			// Wire the orchestrator's event handlers (normally done in initialize())
			orchestrator.subscribeToEvents();

			// Inline checkbox task in the mapped folder
			const inlineFile = fx.vault.getFileByPath("FOLDER_1/Second File.md");
			await orchestrator.processFileImmediate(inlineFile, true);

			// File Source recognises the tagged files as tasks
			await orchestrator.fileSource.createFileTask(
				"FOLDER_1/My First Task.md",
			);
			await orchestrator.fileSource.createFileTask("Elsewhere/Other Task.md");

			const findTask = (id: string) => async () => {
				const tasks: Task[] = await fx.orchestrator
					.getQueryAPI()
					.getAllTasks();
				return tasks.find((t) => t.id === id);
			};
			const fileTask = await waitFor(
				findTask("file-source:FOLDER_1/My First Task.md"),
			);
			const otherFileTask = await waitFor(
				findTask("file-source:Elsewhere/Other Task.md"),
			);
			const tasks: Task[] = await fx.orchestrator.getQueryAPI().getAllTasks();
			const inlineTask = tasks.find(
				(t) => t.filePath === "FOLDER_1/Second File.md",
			);

			expect(inlineTask).toBeDefined();
			expect(getEffectiveProject(inlineTask!)).toBe("project_1");

			expect(fileTask).toBeDefined();
			expect(fileTask!.metadata.tgProject).toMatchObject({
				type: "path",
				name: "project_1",
			});
			expect(getEffectiveProject(fileTask!)).toBe("project_1");
			// Detected project is not written back as an explicit project
			expect(fileTask!.metadata.project).toBeUndefined();

			expect(otherFileTask).toBeDefined();
			expect(otherFileTask!.metadata.tgProject).toBeUndefined();
			expect(getEffectiveProject(otherFileTask!)).toBeUndefined();
		} finally {
			await fx.dispose();
		}
	});
});
