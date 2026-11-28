import { Component, requireApiVersion } from "obsidian";
import type TaskProgressBarPlugin from "../index";
import type { TaskStatusConfig } from "../common/setting-definition";
import "../styles/task-genius-icons.scss";

/** The status categories a task mark can be configured under. */
export type TaskStatusCategory =
	| "notStarted"
	| "inProgress"
	| "completed"
	| "abandoned"
	| "planned";

const STATUS_CATEGORIES: ReadonlySet<string> = new Set<TaskStatusCategory>([
	"notStarted",
	"inProgress",
	"completed",
	"abandoned",
	"planned",
]);

/** The <body> class that turns the icon rules in task-genius-icons.scss on. */
export const TASK_GENIUS_ICONS_BODY_CLASS = "task-genius-checkbox";

/** The attribute naming a task checkbox's status category, which the icon rules key on. */
export const STATUS_CATEGORY_ATTR = "data-tg-status";

const TASK_MARK_ATTR = "data-task";

/**
 * Task checkboxes as Obsidian and plugins render them: a checkbox carrying
 * its own task mark (Live Preview, Task Genius views), and a checkbox whose
 * list item carries the mark, directly or through a paragraph (Reading view).
 */
const TASK_CHECKBOX_SELECTOR = [
	`input[type="checkbox"][${TASK_MARK_ATTR}]`,
	`[${TASK_MARK_ATTR}] > input[type="checkbox"]`,
	`[${TASK_MARK_ATTR}] > p > input[type="checkbox"]`,
].join(", ");

/**
 * Containers whose checkboxes keep Obsidian's look: the README of a plugin or
 * theme in Obsidian's community browser documents someone else's plugin, it
 * holds none of the user's tasks.
 */
const EXCLUDED_CONTAINER_SELECTOR = ".community-modal-readme";

const ELEMENT_NODE = 1;

function isStatusCategory(value: string): value is TaskStatusCategory {
	return STATUS_CATEGORIES.has(value);
}

function isCheckbox(el: Element): boolean {
	return el.matches('input[type="checkbox"]');
}

/**
 * Map each configured task mark (the `|`-separated marks of
 * settings.taskStatuses) to its status category. A mark configured under
 * more than one category takes the last one, as the generated per-mark
 * stylesheet used to.
 */
export function buildStatusCategoryMap(
	taskStatuses: TaskStatusConfig,
): Map<string, TaskStatusCategory> {
	const categories = new Map<string, TaskStatusCategory>();
	for (const [status, marks] of Object.entries(taskStatuses)) {
		if (!isStatusCategory(status) || typeof marks !== "string") {
			continue;
		}
		for (const mark of marks.split("|")) {
			categories.set(mark, status);
		}
	}
	return categories;
}

/**
 * The task mark a checkbox shows: its own `data-task`, else that of its list
 * item, which holds it directly or through a paragraph (loose lists).
 */
export function getCheckboxTaskMark(checkbox: Element): string | null {
	const own = checkbox.getAttribute(TASK_MARK_ATTR);
	if (own !== null) {
		return own;
	}
	const parent = checkbox.parentElement;
	if (!parent) {
		return null;
	}
	const fromParent = parent.getAttribute(TASK_MARK_ATTR);
	if (fromParent !== null) {
		return fromParent;
	}
	if (parent.localName === "p") {
		return parent.parentElement?.getAttribute(TASK_MARK_ATTR) ?? null;
	}
	return null;
}

/**
 * Set a checkbox's `data-tg-status` to the category of its task mark, or
 * remove it when the mark has no configured category or the checkbox is in
 * an excluded container.
 */
export function markTaskCheckbox(
	checkbox: Element,
	categories: ReadonlyMap<string, TaskStatusCategory>,
): void {
	const mark = checkbox.closest(EXCLUDED_CONTAINER_SELECTOR)
		? null
		: getCheckboxTaskMark(checkbox);
	const category = mark === null ? undefined : categories.get(mark);
	if (category === undefined) {
		if (checkbox.hasAttribute(STATUS_CATEGORY_ATTR)) {
			checkbox.removeAttribute(STATUS_CATEGORY_ATTR);
		}
		return;
	}
	if (checkbox.getAttribute(STATUS_CATEGORY_ATTR) !== category) {
		checkbox.setAttribute(STATUS_CATEGORY_ATTR, category);
	}
}

/**
 * Mark every task checkbox in `root`, root included, and clear the marks of
 * checkboxes that no longer belong to a task.
 */
export function markTaskCheckboxesIn(
	root: Element,
	categories: ReadonlyMap<string, TaskStatusCategory>,
): void {
	if (isCheckbox(root)) {
		markTaskCheckbox(root, categories);
	}
	root.querySelectorAll(
		`${TASK_CHECKBOX_SELECTOR}, [${STATUS_CATEGORY_ATTR}]`,
	).forEach((checkbox) => markTaskCheckbox(checkbox, categories));
}

/**
 * Re-mark the checkboxes whose task mark comes from `el`, after its
 * `data-task` changed: `el` itself, and its child checkboxes, directly or
 * through a paragraph.
 */
function markAfterTaskMarkChange(
	el: Element,
	categories: ReadonlyMap<string, TaskStatusCategory>,
): void {
	if (isCheckbox(el)) {
		markTaskCheckbox(el, categories);
		return;
	}
	for (const child of Array.from(el.children)) {
		if (isCheckbox(child)) {
			markTaskCheckbox(child, categories);
		} else if (child.localName === "p") {
			for (const grandchild of Array.from(child.children)) {
				if (isCheckbox(grandchild)) {
					markTaskCheckbox(grandchild, categories);
				}
			}
		}
	}
}

/**
 * Keeps the task checkboxes of one window's document marked with their
 * status category while the icons are on.
 *
 * Checkboxes come from many renderers (Live Preview, Reading view, embeds,
 * hover previews, Task Genius views, other plugins) and change mark in place,
 * so the document is observed for new checkboxes and for `data-task` changes
 * rather than each renderer marking its own. Only checkboxes are written to;
 * in the editor they live inside CodeMirror widgets, whose DOM mutations
 * CodeMirror ignores.
 */
class DocumentCheckboxMarker {
	private readonly observer: MutationObserver;

	constructor(
		private readonly doc: Document,
		private readonly getCategories: () => ReadonlyMap<
			string,
			TaskStatusCategory
		>,
	) {
		const Observer = doc.defaultView?.MutationObserver ?? MutationObserver;
		this.observer = new Observer((records) => this.onMutations(records));
	}

	start(): void {
		const body = this.doc.body;
		body.classList.add(TASK_GENIUS_ICONS_BODY_CLASS);
		markTaskCheckboxesIn(body, this.getCategories());
		this.observer.observe(body, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: [TASK_MARK_ATTR],
		});
	}

	/** Re-mark every checkbox, after the configured task marks changed. */
	refresh(): void {
		markTaskCheckboxesIn(this.doc.body, this.getCategories());
	}

	stop(): void {
		this.observer.disconnect();
		const body = this.doc.body;
		body.classList.remove(TASK_GENIUS_ICONS_BODY_CLASS);
		body.querySelectorAll(`[${STATUS_CATEGORY_ATTR}]`).forEach((el) =>
			el.removeAttribute(STATUS_CATEGORY_ATTR),
		);
	}

	private onMutations(records: MutationRecord[]): void {
		const categories = this.getCategories();
		for (const record of records) {
			if (record.type === "attributes") {
				if (record.target.nodeType === ELEMENT_NODE) {
					markAfterTaskMarkChange(
						record.target as Element,
						categories,
					);
				}
				continue;
			}
			record.addedNodes.forEach((node) => {
				if (node.nodeType === ELEMENT_NODE) {
					markTaskCheckboxesIn(node as Element, categories);
				}
			});
		}
	}
}

/**
 * Manages Task Genius Icons: the icons themselves are static rules in
 * styles.css (src/styles/task-genius-icons.scss), keyed by status category;
 * this turns them on per window and marks task checkboxes with the category
 * of their task mark.
 */
export class TaskGeniusIconManager extends Component {
	private plugin: TaskProgressBarPlugin;
	private categories: Map<string, TaskStatusCategory> = new Map();
	private readonly markers = new Map<Document, DocumentCheckboxMarker>();
	private enabled = false;

	constructor(plugin: TaskProgressBarPlugin) {
		super();
		this.plugin = plugin;
	}

	onload() {
		// Popout windows (Obsidian 0.15.3+) each have their own <body>.
		if (requireApiVersion("0.15.3")) {
			const { workspace } = this.plugin.app;
			this.registerEvent(
				workspace.on("window-open", (_win, popout) => {
					if (this.enabled) {
						this.attach(popout.document);
					}
				}),
			);
			this.registerEvent(
				workspace.on("window-close", (_win, popout) =>
					this.detach(popout.document),
				),
			);
		}

		if (this.plugin.settings.enableTaskGeniusIcons) {
			this.enable();
		}
	}

	onunload() {
		this.disable();
	}

	/**
	 * Enable Task Genius Icons, or re-mark checkboxes if already enabled
	 */
	enable() {
		try {
			this.categories = buildStatusCategoryMap(
				this.plugin.settings.taskStatuses,
			);
			this.enabled = true;
			for (const doc of this.getWindowDocuments()) {
				this.attach(doc);
			}
		} catch (error) {
			console.error("Task Genius: Failed to enable icons:", error);
		}
	}

	/**
	 * Disable Task Genius Icons functionality
	 */
	disable() {
		this.enabled = false;
		try {
			for (const doc of Array.from(this.markers.keys())) {
				this.detach(doc);
			}
		} catch (error) {
			console.error("Task Genius: Failed to disable icons:", error);
		}
	}

	/**
	 * Update functionality when settings change
	 */
	update() {
		if (this.plugin.settings.enableTaskGeniusIcons) {
			this.enable();
		} else {
			this.disable();
		}
	}

	private attach(doc: Document) {
		const existing = this.markers.get(doc);
		if (existing) {
			existing.refresh();
			return;
		}
		const marker = new DocumentCheckboxMarker(doc, () => this.categories);
		this.markers.set(doc, marker);
		marker.start();
	}

	private detach(doc: Document) {
		const marker = this.markers.get(doc);
		if (!marker) {
			return;
		}
		this.markers.delete(doc);
		marker.stop();
	}

	/** The main window's document and those of open popout windows. */
	private getWindowDocuments(): Document[] {
		const { workspace } = this.plugin.app;
		const docs = new Set<Document>([workspace.containerEl.ownerDocument]);
		workspace.iterateAllLeaves((leaf) => {
			docs.add(leaf.view.containerEl.ownerDocument);
		});
		return Array.from(docs);
	}
}
