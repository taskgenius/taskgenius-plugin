import { moment, normalizePath, TFile } from "obsidian";
import { saveCapture } from "@/utils/file/file-operations";

jest.mock("obsidian", () => ({
	...jest.requireActual("obsidian"),
	getFrontMatterInfo: () => ({ exists: false, contentStart: 0 }),
}));

/**
 * Minimal vault that behaves like Obsidian's for the calls saveCapture makes:
 * getFileByPath() is an exact lookup, while create() normalises the path and
 * throws when a file already exists there.
 */
function createVault(initialFiles: Record<string, string> = {}) {
	const files = new Map<string, { file: TFile; data: string }>();
	const add = (path: string, data: string) => {
		const file = new TFile();
		file.path = path;
		file.name = path.split("/").pop() ?? path;
		files.set(path, { file, data });
		return file;
	};
	Object.entries(initialFiles).forEach(([path, data]) => add(path, data));

	const vault = {
		getFileByPath: jest.fn(
			(path: string) => files.get(path)?.file ?? null,
		),
		create: jest.fn(async (path: string, data: string) => {
			const normalized = normalizePath(path);
			if (files.has(normalized)) {
				throw new Error("File already exists.");
			}
			return add(normalized, data);
		}),
		createFolder: jest.fn(async () => undefined),
		read: jest.fn(async (file: TFile) => files.get(file.path)?.data ?? ""),
		process: jest.fn(
			async (file: TFile, fn: (data: string) => string) => {
				const entry = files.get(file.path)!;
				entry.data = fn(entry.data);
				return entry.data;
			},
		),
	};

	return { app: { vault } as any, vault, files };
}

describe("saveCapture target path", () => {
	const today = moment().format("YYYY-MM-DD");
	const dailyNoteOptions = (folder: string) => ({
		targetType: "daily-note" as const,
		appendToFile: "append" as const,
		dailyNoteSettings: { format: "YYYY-MM-DD", folder, template: "" },
	});

	test("appends to an existing daily note when the folder ends with a slash", async () => {
		const { app, vault, files } = createVault({
			[`Today/${today}.md`]: "# Today\n",
		});

		await saveCapture(app, "- [ ] first", dailyNoteOptions("Today/"));
		await saveCapture(app, "- [ ] second", dailyNoteOptions("Today/"));

		expect(vault.create).not.toHaveBeenCalled();
		expect(files.get(`Today/${today}.md`)?.data).toBe(
			"# Today\n- [ ] first\n- [ ] second",
		);
	});

	test("appends on later captures when the folder starts with a slash", async () => {
		const { app, vault, files } = createVault();

		await saveCapture(app, "- [ ] first", dailyNoteOptions("/Today"));
		await saveCapture(app, "- [ ] second", dailyNoteOptions("/Today"));

		expect(vault.create).toHaveBeenCalledTimes(1);
		expect(vault.create).toHaveBeenCalledWith(
			`Today/${today}.md`,
			"- [ ] first",
		);
		expect(files.get(`Today/${today}.md`)?.data).toBe(
			"- [ ] first\n- [ ] second",
		);
	});

	test("appends to an existing fixed target written with extra slashes", async () => {
		const { app, vault, files } = createVault({
			"Inbox/Quick Capture.md": "- [ ] existing",
		});

		await saveCapture(app, "- [ ] new", {
			targetType: "fixed",
			targetFile: "/Inbox//Quick Capture.md",
			appendToFile: "append",
		});

		expect(vault.create).not.toHaveBeenCalled();
		expect(files.get("Inbox/Quick Capture.md")?.data).toBe(
			"- [ ] existing\n- [ ] new",
		);
	});
});
