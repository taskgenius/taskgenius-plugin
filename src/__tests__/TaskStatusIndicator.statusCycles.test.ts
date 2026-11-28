/**
 * Regression test for #352: the status indicator of Task Genius views named
 * and cycled statuses from the deprecated taskStatusCycle/taskStatusMarks,
 * which the settings no longer edit, instead of the configured status
 * cycles. Renamed statuses showed their old (or default) names.
 */

import type TaskProgressBarPlugin from "@/index";
import type { Task } from "@/types/task";
import type { StatusCycle } from "@/common/setting-definition";
import { TaskStatusIndicator } from "@/components/features/task/view/TaskStatusIndicator";

// Minimal stand-ins for the DOM helpers Obsidian adds to HTMLElement.
function installObsidianDomHelpers() {
	const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
	proto.createSpan = function (
		this: HTMLElement,
		opts?: { cls?: string; attr?: Record<string, string> },
	) {
		const el = document.createElement("span");
		if (opts?.cls) el.className = opts.cls;
		for (const [key, value] of Object.entries(opts?.attr ?? {})) {
			el.setAttribute(key, value);
		}
		this.appendChild(el);
		return el;
	};
	proto.setText = function (this: HTMLElement, text: string) {
		this.textContent = text;
	};
	proto.toggleClass = function (
		this: HTMLElement,
		cls: string,
		value: boolean,
	) {
		this.classList.toggle(cls, value);
	};
	proto.detach = function (this: HTMLElement) {
		this.remove();
	};
}

const READING_CYCLE: StatusCycle = {
	id: "reading",
	name: "Reading",
	priority: 0,
	enabled: true,
	cycle: ["Want to read", "Reading", "Read"],
	marks: { "Want to read": " ", Reading: "/", Read: "x" },
};

function createPlugin(statusCycles: StatusCycle[]) {
	return {
		settings: {
			statusCycles,
			// The deprecated single cycle keeps its defaults
			taskStatusCycle: [
				"Not Started",
				"In Progress",
				"Completed",
				"Abandoned",
				"Planned",
			],
			taskStatusMarks: {
				"Not Started": " ",
				"In Progress": "/",
				Completed: "x",
				Abandoned: "-",
				Planned: "?",
			},
			excludeMarksFromCycle: [],
			taskStatuses: {
				completed: "x|X",
				inProgress: ">|/",
				abandoned: "-",
				planned: "?",
				notStarted: " ",
			},
		},
	} as unknown as TaskProgressBarPlugin;
}

function createTask(status: string): Task {
	return {
		id: "books.md-L1",
		content: "Dune",
		filePath: "books.md",
		line: 1,
		completed: false,
		status,
		originalMarkdown: `- [${status}] Dune`,
		metadata: { tags: [], children: [] },
	} as unknown as Task;
}

function renderIndicator(plugin: TaskProgressBarPlugin, task: Task) {
	const onStatusChange = jest.fn();
	const indicator = new TaskStatusIndicator({ task, plugin, onStatusChange });
	const container = document.createElement("div");
	indicator.render(container);
	const element = container.querySelector(
		".task-status-indicator",
	) as HTMLElement;
	return { element, onStatusChange };
}

describe("TaskStatusIndicator status names (#352)", () => {
	beforeAll(installObsidianDomHelpers);

	it("shows the name the status cycle gives the task's mark", () => {
		const { element } = renderIndicator(
			createPlugin([READING_CYCLE]),
			createTask("/"),
		);

		expect(element.textContent).toBe("Reading");
		expect(element.getAttribute("aria-label")).toBe(
			"Status: Reading, next: Read",
		);
	});

	it("cycles to the next status of that cycle", async () => {
		const { element, onStatusChange } = renderIndicator(
			createPlugin([READING_CYCLE]),
			createTask("/"),
		);

		element.click();
		await Promise.resolve();

		expect(onStatusChange).toHaveBeenCalledTimes(1);
		expect(onStatusChange.mock.calls[0][1].status).toBe("x");
		expect(element.textContent).toBe("Read");
	});

	it("uses the cycle that contains the mark", () => {
		const projectCycle: StatusCycle = {
			id: "project",
			name: "Project",
			priority: 1,
			enabled: true,
			cycle: ["Idea", "Drafting"],
			marks: { Idea: "i", Drafting: "d" },
		};

		const { element } = renderIndicator(
			createPlugin([READING_CYCLE, projectCycle]),
			createTask("d"),
		);

		expect(element.textContent).toBe("Drafting");
	});

	it("falls back to the legacy cycle when no cycle is enabled", () => {
		const { element } = renderIndicator(
			createPlugin([{ ...READING_CYCLE, enabled: false }]),
			createTask("/"),
		);

		expect(element.textContent).toBe("In Progress");
	});
});
