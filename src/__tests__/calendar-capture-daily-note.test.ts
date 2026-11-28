/**
 * #531 / #354: a task captured from a calendar day must go to that day's
 * daily note (not today's), and a daily note format with folders in it
 * (e.g. YYYY/MM/YYYY-MM-DD) must create the note inside those folders.
 */
jest.mock("obsidian", () => {
	const actual = jest.requireActual("obsidian");
	const pad = (value: number) => String(value).padStart(2, "0");
	// Enough of moment for the YYYY / MM / DD daily note formats below
	const moment = (input?: Date) => {
		const date = input ? new Date(input.getTime()) : new Date();
		return {
			format: (format: string) =>
				format.replace(/YYYY|MM|DD/g, (token) =>
					token === "YYYY"
						? String(date.getFullYear())
						: token === "MM"
							? pad(date.getMonth() + 1)
							: pad(date.getDate()),
				),
		};
	};
	return {
		...actual,
		moment,
		getFrontMatterInfo: () => ({ exists: false, contentStart: 0 }),
	};
});
jest.mock("@/components/ui/suggest", () => ({
	SuggestManager: class {
		startManaging() {}
		stopManaging() {}
	},
}));
jest.mock("@/editor-extensions/core/markdown-editor", () => ({}));
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

// Calendar component dependencies
const mockQuickCaptureModals: { metadata: Record<string, unknown> }[] = [];
jest.mock(
	"@/components/features/quick-capture/modals/QuickCaptureModalWithSwitch",
	() => ({
		QuickCaptureModal: class {
			constructor(
				_app: unknown,
				_plugin: unknown,
				metadata: Record<string, unknown>,
			) {
				mockQuickCaptureModals.push({ metadata });
			}
			open() {}
		},
	}),
);
jest.mock("@taskgenius/calendar", () => ({
	Calendar: class {},
	DateFnsAdapter: class {},
	ViewRegistry: class {
		register() {}
	},
	hideWeekends: jest.fn(),
	workingHours: jest.fn(),
	onlyDays: jest.fn(),
	hideDays: jest.fn(),
}));
jest.mock("@/components/features/calendar/views/tg-agenda-view", () => ({
	TGAgendaView: class {},
}));
jest.mock("@/components/features/calendar/views/tg-year-view", () => ({
	TGYearView: class {},
}));
jest.mock("@/components/features/task/view/details", () => ({
	createTaskCheckbox: jest.fn(),
}));
jest.mock("@/utils/adapters/TaskCalendarAdapter", () => ({}));

import { normalizePath, TFile } from "obsidian";
import { saveCapture } from "@/utils/file/file-operations";
import { BaseQuickCaptureModal } from "@/components/features/quick-capture/modals/BaseQuickCaptureModal";
import type { TaskMetadata } from "@/components/features/quick-capture/modals/BaseQuickCaptureModal";
import { CalendarComponent } from "@/components/features/calendar";
import type TaskProgressBarPlugin from "@/index";

const DEC_17 = new Date(2025, 11, 17);
const pad = (value: number) => String(value).padStart(2, "0");
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
	now.getDate(),
)}`;

/** Vault with the calls saveCapture makes; create() rejects existing paths */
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

	return {
		app: { vault, loadLocalStorage: () => null } as never,
		vault,
		files,
	};
}

const dailyNoteSettings = (format: string, folder: string, template = "") => ({
	format,
	folder,
	template,
});

describe("saveCapture daily note date (#531)", () => {
	test("writes to the daily note of the given date", async () => {
		const { app, vault, files } = createVault();

		await saveCapture(
			app,
			"- [ ] Plan",
			{
				targetType: "daily-note",
				appendToFile: "append",
				dailyNoteSettings: dailyNoteSettings("YYYY-MM-DD", "Daily"),
			},
			DEC_17,
		);

		expect(vault.create).toHaveBeenCalledWith(
			"Daily/2025-12-17.md",
			"- [ ] Plan",
		);
		expect(files.has(`Daily/${today}.md`)).toBe(false);
	});

	test("still writes to today's daily note without a date", async () => {
		const { app, vault } = createVault();

		await saveCapture(app, "- [ ] Now", {
			targetType: "daily-note",
			appendToFile: "append",
			dailyNoteSettings: dailyNoteSettings("YYYY-MM-DD", "Daily"),
		});

		expect(vault.create).toHaveBeenCalledWith(
			`Daily/${today}.md`,
			"- [ ] Now",
		);
	});

	test("creates the folders of a nested format and applies the template (#354)", async () => {
		const template = "---\ntags: DailyNote\n---\n## Tasks\n";
		const { app, vault, files } = createVault({
			"Templates/Daily.md": template,
		});

		await saveCapture(
			app,
			"- [ ] Plan",
			{
				targetType: "daily-note",
				appendToFile: "append",
				dailyNoteSettings: dailyNoteSettings(
					"YYYY/MM/YYYY-MM-DD",
					"Journal",
					"Templates/Daily",
				),
			},
			DEC_17,
		);

		expect(vault.createFolder).toHaveBeenCalledWith("Journal/2025/12");
		expect(files.get("Journal/2025/12/2025-12-17.md")?.data).toBe(
			"---\ntags: DailyNote\n---\n## Tasks\n\n\n- [ ] Plan",
		);
	});
});

class TestCaptureModal extends BaseQuickCaptureModal {
	protected processContentWithMetadata(content: string): string {
		return content;
	}
	protected createUI(): void {}
	protected updateTargetDisplay(): void {}
	protected initializeComponents(): void {}
	protected resetUIElements(): void {}

	get targetPath(): string {
		return this.tempTargetFilePath;
	}
	save(content: string): Promise<void> {
		return this.saveContent(content);
	}
	clear(): void {
		this.handleClear();
	}
}

describe("quick capture modal capture date (#531)", () => {
	function openModal(metadata: TaskMetadata) {
		const { app, files } = createVault();
		const plugin = {
			settings: {
				preferMetadataFormat: "tasks",
				quickCapture: {
					targetType: "daily-note",
					appendToFile: "append",
					targetFile: "Inbox.md",
					dailyNoteSettings: dailyNoteSettings("YYYY-MM-DD", "Daily"),
				},
			},
		} as unknown as TaskProgressBarPlugin;
		const modal = new TestCaptureModal(app, plugin, "checkbox", metadata);
		return { modal, files };
	}

	test("targets the daily note of the capture date", async () => {
		const { modal, files } = openModal({
			dueDate: DEC_17,
			captureDate: DEC_17,
		});

		expect(modal.targetPath).toBe("Daily/2025-12-17.md");

		await modal.save("- [ ] Plan");
		expect(files.get("Daily/2025-12-17.md")?.data).toBe("- [ ] Plan");
	});

	test("keeps the capture date for the next capture after clearing", async () => {
		const { modal, files } = openModal({ captureDate: DEC_17 });

		await modal.save("- [ ] First");
		modal.clear();
		await modal.save("- [ ] Second");

		expect(files.get("Daily/2025-12-17.md")?.data).toBe(
			"- [ ] First\n- [ ] Second",
		);
	});

	test("uses today's daily note without a capture date", async () => {
		const { modal, files } = openModal({ dueDate: DEC_17 });

		expect(modal.targetPath).toBe(`Daily/${today}.md`);

		await modal.save("- [ ] Plan");
		expect(files.has(`Daily/${today}.md`)).toBe(true);
	});
});

describe("calendar quick capture date (#531)", () => {
	const calendar = Object.create(CalendarComponent.prototype) as Record<
		string,
		(...args: unknown[]) => void
	>;
	const dayAfter = new Date(2025, 11, 18);

	beforeEach(() => {
		mockQuickCaptureModals.length = 0;
	});

	test("double-clicking a day captures to that day", () => {
		calendar.handleDateDoubleClick(DEC_17);
		calendar.handleTimeSlotDoubleClick(DEC_17);

		expect(mockQuickCaptureModals.map((m) => m.metadata.captureDate)).toEqual(
			[DEC_17, DEC_17],
		);
	});

	test("selecting a range captures to its first day", () => {
		calendar.handleDateRangeSelect(DEC_17, dayAfter);
		calendar.handleTimeRangeSelect(DEC_17, dayAfter);

		expect(mockQuickCaptureModals.map((m) => m.metadata.captureDate)).toEqual(
			[DEC_17, DEC_17],
		);
	});
});
