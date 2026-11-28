/**
 * Habits added in settings must show up in the Habits view right away
 * (issues #583 / #294 / #587).
 */

import { Component } from "obsidian";
import { getAllDailyNotes } from "obsidian-daily-notes-interface";
import { HabitManager, refreshHabits } from "../managers/habit-manager";
import { createMockApp } from "./mockUtils";
import type TaskProgressBarPlugin from "../index";
import type { BaseHabitData } from "../types/habit-card";

jest.mock("obsidian-daily-notes-interface", () => ({
	getAllDailyNotes: jest.fn(() => ({})),
	getDateFromFile: jest.fn(() => null),
	getDailyNote: jest.fn(),
	createDailyNote: jest.fn(),
	appHasDailyNotesPluginLoaded: jest.fn(() => true),
	getDailyNoteSettings: jest.fn(() => ({ folder: "" })),
}));

const mockedGetAllDailyNotes = jest.mocked(getAllDailyNotes);

function dailyHabit(id: string, name: string): BaseHabitData {
	return { id, name, icon: "circle-check", type: "daily", property: id };
}

class FakePlugin extends Component {
	app = createMockApp();
	habitManager?: HabitManager;
	settings: {
		enableIndexer: boolean;
		habit: { enableHabits: boolean; habits: BaseHabitData[] };
	};

	constructor(enableHabits: boolean, habits: BaseHabitData[]) {
		super();
		this.settings = {
			enableIndexer: false,
			habit: { enableHabits, habits },
		};
	}
}

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function createLoadedPlugin(enableHabits: boolean, habits: BaseHabitData[]) {
	const fake = new FakePlugin(enableHabits, habits);
	fake.load();
	return {
		fake,
		plugin: fake as unknown as TaskProgressBarPlugin,
	};
}

describe("refreshHabits", () => {
	beforeEach(() => {
		mockedGetAllDailyNotes.mockReset();
		mockedGetAllDailyNotes.mockReturnValue({});
	});

	it("creates the habit manager when habits were enabled after startup", async () => {
		// Habits were disabled when the plugin loaded, so no manager exists
		const { fake, plugin } = createLoadedPlugin(false, []);
		expect(fake.habitManager).toBeUndefined();

		// The user enables habits and adds one from the settings tab
		fake.settings.habit.enableHabits = true;
		fake.settings.habit.habits.push(dailyHabit("read", "Read"));
		await refreshHabits(plugin);
		await flushPromises();

		expect(fake.habitManager).toBeInstanceOf(HabitManager);
		expect(fake.habitManager?.habits.map((h) => h.name)).toEqual(["Read"]);
		expect(fake.app.workspace.trigger).toHaveBeenCalledWith(
			"task-genius:habit-index-updated",
			fake.habitManager?.habits
		);
	});

	it("re-reads added, edited and deleted habits into an existing manager", async () => {
		const { fake, plugin } = createLoadedPlugin(true, [
			dailyHabit("read", "Read"),
		]);
		// Habits enabled at startup: the plugin creates the manager on load
		const manager = new HabitManager(plugin);
		fake.habitManager = manager;
		fake.addChild(manager);
		await flushPromises();
		expect(manager.habits.map((h) => h.name)).toEqual(["Read"]);

		fake.settings.habit.habits.push(dailyHabit("run", "Run"));
		await refreshHabits(plugin);
		expect(manager.habits.map((h) => h.name)).toEqual(["Read", "Run"]);

		fake.settings.habit.habits[0] = dailyHabit("read", "Read a book");
		fake.settings.habit.habits.splice(1, 1);
		await refreshHabits(plugin);
		expect(fake.habitManager).toBe(manager);
		expect(manager.habits.map((h) => h.name)).toEqual(["Read a book"]);
	});

	it("does nothing while habits are disabled", async () => {
		const { fake, plugin } = createLoadedPlugin(false, [
			dailyHabit("read", "Read"),
		]);
		await refreshHabits(plugin);
		expect(fake.habitManager).toBeUndefined();
	});
});

describe("HabitManager.initializeHabits", () => {
	it("still lists the habits when the daily notes folder is missing", async () => {
		mockedGetAllDailyNotes.mockImplementation(() => {
			throw new Error("Failed to find daily notes folder");
		});
		const { plugin } = createLoadedPlugin(true, [
			dailyHabit("read", "Read"),
		]);
		const manager = new HabitManager(plugin);

		await expect(manager.initializeHabits()).resolves.toBeUndefined();
		expect(manager.habits.map((h) => h.name)).toEqual(["Read"]);
	});
});
