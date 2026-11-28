import { moment, normalizePath, TFile } from "obsidian";
import {
	addDefaultTagsToTaskLines,
	saveCapture,
} from "@/utils/file/file-operations";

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

describe("quick capture default tags", () => {
	test("appends the tags to every task line", () => {
		expect(
			addDefaultTagsToTaskLines(
				"- [ ] Buy milk 📅 2025-01-01\n    - [x] Sub task\n1. [ ] Numbered",
				"#todo",
			),
		).toBe(
			"- [ ] Buy milk 📅 2025-01-01 #todo\n    - [x] Sub task #todo\n1. [ ] Numbered #todo",
		);
	});

	test("leaves non-task lines alone", () => {
		expect(
			addDefaultTagsToTaskLines("Just a note\n- list item\n\n", "#todo"),
		).toBe("Just a note\n- list item\n\n");
	});

	test("accepts several tags with or without # and skips tags already present", () => {
		expect(
			addDefaultTagsToTaskLines("- [ ] Task #todo", "todo, #inbox  work"),
		).toBe("- [ ] Task #todo #inbox #work");
	});

	test("does not treat a nested tag as the configured tag", () => {
		expect(addDefaultTagsToTaskLines("- [ ] Task #todo/later", "#todo")).toBe(
			"- [ ] Task #todo/later #todo",
		);
	});

	test("keeps a trailing block id at the end of the line", () => {
		expect(addDefaultTagsToTaskLines("- [ ] Task ^abc-123", "#todo")).toBe(
			"- [ ] Task #todo ^abc-123",
		);
	});

	test("returns the content unchanged when no tags are configured", () => {
		expect(addDefaultTagsToTaskLines("- [ ] Task", "")).toBe("- [ ] Task");
		expect(addDefaultTagsToTaskLines("- [ ] Task", undefined)).toBe(
			"- [ ] Task",
		);
	});

	test("saveCapture writes the default tags on captured tasks", async () => {
		const { app, files } = createVault({ "Inbox.md": "# Inbox\n" });

		await saveCapture(app, "- [ ] new task\nplain note", {
			targetType: "fixed",
			targetFile: "Inbox.md",
			appendToFile: "append",
			defaultTags: "#todo",
		});

		expect(files.get("Inbox.md")?.data).toBe(
			"# Inbox\n- [ ] new task #todo\nplain note",
		);
	});

	test("saveCapture adds no tags by default", async () => {
		const { app, files } = createVault({ "Inbox.md": "# Inbox\n" });

		await saveCapture(app, "- [ ] new task", {
			targetType: "fixed",
			targetFile: "Inbox.md",
			appendToFile: "append",
		});

		expect(files.get("Inbox.md")?.data).toBe("# Inbox\n- [ ] new task");
	});
});