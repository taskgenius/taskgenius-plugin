/**
 * Issues #561 / #579 — tasks of a deleted or moved file keep showing up after
 * a restart ("Edit in file" does nothing, toggling fails, the project they
 * belong to can't be cleaned up).
 *
 * The index is restored from the persisted snapshot on startup and the vault
 * is not rescanned when that snapshot has tasks. A removal is not persisted
 * by itself, and files deleted while Obsidian was closed never fire an event,
 * so files that are gone must be dropped from the restored index on startup.
 */

import localforage from "localforage";
import { DataflowOrchestrator } from "@/dataflow/Orchestrator";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import type TaskProgressBarPlugin from "@/index";
import type { Task } from "@/types/task";
import {
	FakeApp,
	FakeMetadataCache,
	FakeVault,
} from "./_fixtures/buildOrchestrator";

// IndexedDB stores and returns copies. The localforage mock keeps references,
// which would let in-memory index changes leak into "persisted" data.
function clone(value: unknown): unknown {
	if (value instanceof Map) {
		return new Map(Array.from(value, ([k, v]) => [clone(k), clone(v)]));
	}
	if (value instanceof Set) {
		return new Set(Array.from(value, (v) => clone(v)));
	}
	if (Array.isArray(value)) {
		return value.map((v) => clone(v));
	}
	if (value && typeof value === "object") {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value)) out[k] = clone(v);
		return out;
	}
	return value;
}

const realCreateInstance = localforage.createInstance;
beforeAll(() => {
	(localforage as any).createInstance = (options: any) => {
		const instance: any = realCreateInstance(options);
		const setItem = instance.setItem.bind(instance);
		const getItem = instance.getItem.bind(instance);
		instance.setItem = async (key: string, value: unknown) => {
			await setItem(key, clone(value));
			return value;
		};
		instance.getItem = async (key: string) => clone(await getItem(key));
		return instance;
	};
});
afterAll(() => {
	(localforage as any).createInstance = realCreateInstance;
});

interface Session {
	orchestrator: DataflowOrchestrator;
	vault: FakeVault;
	dispose(): Promise<void>;
}

/** Start a plugin session on a vault; sessions sharing appId share storage. */
async function startSession(
	appId: string,
	files: Record<string, string>,
): Promise<Session> {
	const vault = new FakeVault(files);
	const metadataCache = new FakeMetadataCache();
	const app = new FakeApp(vault, metadataCache);
	app.appId = appId;
	const plugin = {
		app,
		settings: { ...DEFAULT_SETTINGS },
		manifest: { id: "task-genius-test", name: "Task Genius", version: "1" },
		getIcsManager: () => undefined,
		saveSettings: async () => {},
		registerEvent: () => {},
	};
	const orchestrator = new DataflowOrchestrator(
		app as any,
		vault as any,
		metadataCache as any,
		plugin as unknown as TaskProgressBarPlugin,
	);
	(plugin as any).dataflowOrchestrator = orchestrator;
	(orchestrator as any).workerOrchestrator.setWorkersEnabled(false);
	await orchestrator.initialize();
	return {
		orchestrator,
		vault,
		dispose: () => orchestrator.cleanup(),
	};
}

async function taskFiles(session: Session): Promise<string[]> {
	const tasks: Task[] = await session.orchestrator
		.getQueryAPI()
		.getAllTasks();
	return Array.from(new Set(tasks.map((t) => t.filePath))).sort();
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("Stale tasks of deleted files (#561, #579)", () => {
	const files = {
		"keep.md": "- [ ] keep me #project/Kept\n",
		"gone.md": "- [ ] stale task #project/Old\n",
	};

	it("does not restore a file that was deleted while the plugin was running", async () => {
		const appId = "stale-delete-running";
		const first = await startSession(appId, files);
		expect(await taskFiles(first)).toEqual(["gone.md", "keep.md"]);

		const gone = first.vault.getFileByPath("gone.md")!;
		await first.vault.delete(gone);
		await flush();
		expect(await taskFiles(first)).toEqual(["keep.md"]);
		await first.dispose();

		// Restart: the vault no longer has gone.md
		const second = await startSession(appId, {
			"keep.md": files["keep.md"],
		});
		try {
			expect(await taskFiles(second)).toEqual(["keep.md"]);
		} finally {
			await second.dispose();
		}
	});

	it("drops files deleted while Obsidian was closed from the restored index", async () => {
		const appId = "stale-delete-closed";
		const first = await startSession(appId, files);
		expect(await taskFiles(first)).toEqual(["gone.md", "keep.md"]);
		await first.dispose();

		// gone.md was deleted (or renamed) outside Obsidian
		const second = await startSession(appId, {
			"keep.md": files["keep.md"],
		});
		try {
			expect(await taskFiles(second)).toEqual(["keep.md"]);
			const projects = (await second.orchestrator.getQueryAPI().getAllTasks())
				.map((t) => t.metadata.project)
				.filter(Boolean);
			expect(projects).toEqual(["Kept"]);
		} finally {
			await second.dispose();
		}

		// The cleanup is persisted, so the stale file stays gone afterwards
		const third = await startSession(appId, {
			"keep.md": files["keep.md"],
		});
		try {
			const repo: any = (third.orchestrator as any).repository;
			const stored = await repo.storage.loadConsolidated();
			expect(Array.from(stored.data.files.keys())).toEqual(["keep.md"]);
			expect(await taskFiles(third)).toEqual(["keep.md"]);
		} finally {
			await third.dispose();
		}
	});

	it("removes orphaned tasks and file tasks of missing files", async () => {
		const session = await startSession("stale-orphans", {
			"keep.md": files["keep.md"],
		});
		const repo: any = (session.orchestrator as any).repository;
		try {
			const orphan = {
				id: "orphan",
				content: "orphan",
				filePath: "moved.md",
				line: 0,
				completed: false,
				status: " ",
				originalMarkdown: "- [ ] orphan",
				metadata: { tags: [], children: [], project: "Old" },
			} as Task;
			// A task without a file entry, and a file task of a deleted file
			const snapshot = await repo.indexer.getIndexSnapshot();
			snapshot.tasks.set(orphan.id, orphan);
			await repo.updateFileTask({
				...orphan,
				id: "file-source:moved.md",
			});
			expect(await taskFiles(session)).toEqual(["keep.md", "moved.md"]);

			const removed: string[] = await repo.removeMissingFiles();

			expect(removed).toEqual(["moved.md"]);
			expect(await taskFiles(session)).toEqual(["keep.md"]);
			expect(await repo.removeMissingFiles()).toEqual([]);
		} finally {
			await session.dispose();
		}
	});
});
