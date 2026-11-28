/**
 * Workflow stage transitions driven through the editor context menu
 * (issues #341 / #373): moving a stage task to the next stage must create the
 * next stage task, not only complete the current one.
 */

import type { Editor, Menu } from "obsidian";
import {
	createWorkflowStageTransition,
	updateWorkflowContextMenu,
} from "../editor-extensions/workflow/workflow-handler";
import { createMockPlugin, createMockText } from "./mockUtils";
import type { WorkflowDefinition } from "../common/setting-definition";
import type TaskProgressBarPlugin from "../index";

type Change = { from: number; to: number; insert: string };

interface FakeMenuItem {
	title: string;
	click?: () => void;
	submenu?: FakeMenu;
	setTitle(title: string): FakeMenuItem;
	setIcon(icon: string): FakeMenuItem;
	setSubmenu(): FakeMenu;
	onClick(cb: () => void): FakeMenuItem;
}

interface FakeMenu {
	items: FakeMenuItem[];
	addItem(cb: (item: FakeMenuItem) => void): FakeMenu;
	addSeparator(): FakeMenu;
}

function createFakeMenu(): FakeMenu {
	const menu: FakeMenu = {
		items: [],
		addItem(cb) {
			const item: FakeMenuItem = {
				title: "",
				setTitle(title) {
					item.title = title;
					return item;
				},
				setIcon() {
					return item;
				},
				setSubmenu() {
					item.submenu = createFakeMenu();
					return item.submenu;
				},
				onClick(clickCb) {
					item.click = clickCb;
					return item;
				},
			};
			cb(item);
			menu.items.push(item);
			return menu;
		},
		addSeparator() {
			return menu;
		},
	};
	return menu;
}

function applyChanges(content: string, changes: Change[]): string {
	const unique = changes.filter(
		(change, index) =>
			changes.findIndex(
				(other) =>
					other.from === change.from &&
					other.to === change.to &&
					other.insert === change.insert
			) === index
	);
	return [...unique]
		.sort((a, b) => b.from - a.from)
		.reduce(
			(text, change) =>
				text.slice(0, change.from) + change.insert + text.slice(change.to),
			content
		);
}

/**
 * Minimal editor: holds the document text, exposes the cursor line and
 * applies dispatched changes.
 */
function createFakeEditor(initial: string, cursorLine: number) {
	let content = initial;
	const editor = {
		cursorLine,
		getCursor: () => ({ line: editor.cursorLine, ch: 0 }),
		getLine: (line: number) => content.split("\n")[line],
		posToOffset: () => 0,
		cm: {
			get state() {
				return { doc: createMockText(content) };
			},
			dispatch: (spec: { changes: Change[] }) => {
				content = applyChanges(content, spec.changes);
			},
		},
		getContent: () => content,
	};
	return editor;
}

function clickMenuItem(
	plugin: TaskProgressBarPlugin,
	editor: ReturnType<typeof createFakeEditor>,
	title: string
) {
	const menu = createFakeMenu();
	updateWorkflowContextMenu(
		menu as unknown as Menu,
		editor as unknown as Editor,
		plugin
	);
	const workflowItem = menu.items.find((item) => item.title === "Workflow");
	const entry = workflowItem?.submenu?.items.find(
		(item) => item.title === title
	);
	expect(entry).toBeDefined();
	entry?.click?.();
}

describe("Workflow stage transitions from the context menu", () => {
	const workflow: WorkflowDefinition = {
		id: "project_workflow",
		name: "Project Workflow",
		description: "",
		stages: [
			{
				id: "planning",
				name: "Planning",
				type: "linear",
				next: "in_progress",
			},
			{
				id: "in_progress",
				name: "In Progress",
				type: "linear",
				next: "review",
			},
			{
				id: "review",
				name: "Review",
				type: "linear",
				canProceedTo: ["completed"],
			},
			{
				id: "completed",
				name: "Completed",
				type: "terminal",
			},
		],
		metadata: { version: "1.0", created: "", lastModified: "" },
	};

	let plugin: TaskProgressBarPlugin;

	beforeEach(() => {
		plugin = createMockPlugin({
			workflow: {
				enableWorkflow: true,
				autoRemoveLastStageMarker: false,
				autoAddTimestamp: false,
				timestampFormat: "YYYY-MM-DD HH:mm:ss",
				removeTimestampOnTransition: false,
				calculateSpentTime: false,
				spentTimeFormat: "HH:mm:ss",
				calculateFullSpentTime: false,
				definitions: [workflow],
				autoAddNextTask: false,
			},
		});
	});

	it("creates the next stage task when moving past the first stage", () => {
		const editor = createFakeEditor(
			"- [ ] Project #workflow/project_workflow",
			0
		);

		const stageLines = () => editor.getContent().split("\n").slice(1);

		clickMenuItem(plugin, editor, "Move to stage Planning");
		expect(stageLines()).toEqual(["\t- [ ] Planning [stage::planning]"]);

		editor.cursorLine = 1;
		clickMenuItem(plugin, editor, "Move to In Progress");
		expect(stageLines()).toEqual([
			"\t- [x] Planning [stage::planning]",
			"\t- [ ] In Progress [stage::in_progress]",
		]);

		editor.cursorLine = 2;
		clickMenuItem(plugin, editor, "Move to Review");
		expect(stageLines()).toEqual([
			"\t- [x] Planning [stage::planning]",
			"\t- [x] In Progress [stage::in_progress]",
			"\t- [ ] Review [stage::review]",
		]);
	});

	it("offers 'Move to stage' (not 'Complete stage') for a canProceedTo stage directly under the root", () => {
		const editor = createFakeEditor(
			[
				"- [ ] Project #workflow/project_workflow",
				"\t- [ ] Review [stage::review]",
			].join("\n"),
			1
		);

		clickMenuItem(plugin, editor, "Move to stage Completed");
		expect(editor.getContent().split("\n")).toEqual([
			"- [ ] Project #workflow/project_workflow",
			"\t- [x] Review [stage::review]",
			"\t- [ ] Completed [stage::completed]",
		]);
	});

	it("computes the final stage from the transitioned line, not the line above it", () => {
		const content = [
			"- [ ] Project #workflow/project_workflow",
			"\t- [ ] Planning [stage::planning]",
		].join("\n");
		const editor = createFakeEditor(content, 1);

		const changes = createWorkflowStageTransition(
			plugin,
			editor as unknown as Editor,
			"\t- [ ] Planning [stage::planning]",
			1,
			workflow.stages[1],
			false
		);

		expect(applyChanges(content, changes).split("\n")).toEqual([
			"- [ ] Project #workflow/project_workflow",
			"\t- [x] Planning [stage::planning]",
			"\t- [ ] In Progress [stage::in_progress]",
		]);
	});
});
