import type { Task, TgProject } from "@/types/task";
import { DateInheritanceAugmentor } from "./DateInheritanceAugmentor";
import { App, Vault, MetadataCache } from "obsidian";
import { ProjectConfiguration } from "../../common/setting-definition";
import { toProjectTagValue } from "@/utils/task/project-name";

export interface AugmentContext {
	filePath: string;
	fileMeta?: Record<string, unknown>;
	projectName?: string;
	projectMeta?: Record<string, unknown>;
	tasks: Task[];
}

export interface FileContext {
	filePath: string;
	fileMeta?: Record<string, unknown>;
	project?: { name?: string; data?: Record<string, unknown> } | null;
}

/** String() of an arbitrary metadata value, taken as `unknown` so it is not narrowed to `{}` */
function stringifyValue(value: unknown): string {
	return String(value);
}

/** Parsed task that may still carry a legacy root-level priority */
type LegacyPriorityTask = Task & { priority?: number };

export interface InheritanceStrategy {
	// Priority order: task > file > project > default
	scalarPriority: ("task" | "file" | "project" | "default")[];
	// For arrays: merge and deduplicate with stable ordering
	arrayMergeStrategy: "task-first" | "file-first" | "project-first";
	// Special handling for specific fields
	statusCompletionSource: "task-only" | "allow-inheritance";
	recurrenceSource: "task-explicit" | "allow-inheritance";
	// Per-key inheritance control for subtasks
	subtaskInheritance: Record<string, boolean>;
}

/**
 * TaskAugmentor - Complete inheritance and augmentation implementation
 *
 * Implements the full inheritance strategy as specified in the refactor plan:
 * - Scalar fields: task explicit > file > project > default
 * - Arrays: merge and deduplicate (preserving stable order)
 * - Status/completion: only from task level
 * - Recurrence: task explicit priority
 * - Subtask inheritance: per-key control based on configuration
 */
export class Augmentor {
	private strategy: InheritanceStrategy;
	private dateInheritanceAugmentor?: DateInheritanceAugmentor;
	private projectConfig?: ProjectConfiguration;
	// Respect plugin setting: file frontmatter inheritance toggle
	private fileFrontmatterInheritanceEnabled = true;

	constructor(options?: {
		inherit?: Record<string, "task" | "file" | "project" | "merge-array">;
		strategy?: Partial<InheritanceStrategy>;
		app?: App;
		vault?: Vault;
		metadataCache?: MetadataCache;
	}) {
		// Default strategy based on refactor plan requirements
		this.strategy = {
			scalarPriority: ["task", "file", "project", "default"],
			arrayMergeStrategy: "task-first",
			statusCompletionSource: "task-only",
			recurrenceSource: "task-explicit",
			subtaskInheritance: {
				// Default: most fields inherit, sensitive fields don't
				tags: true,
				project: true,
				priority: true,
				dueDate: false,
				startDate: false,
				scheduledDate: false,
				completed: false,
				status: false,
				recurrence: false,
				onCompletion: false,
			},
			...options?.strategy,
		};

		// Initialize date inheritance augmentor if Obsidian context is available
		if (options?.app && options?.vault && options?.metadataCache) {
			this.dateInheritanceAugmentor = new DateInheritanceAugmentor(
				options.app,
				options.vault,
				options.metadataCache,
			);
		}
	}

	/**
	 * Update settings from plugin to control inheritance behavior
	 */
	public updateSettings(
		settings: Partial<{
			fileMetadataInheritance?: {
				enabled?: boolean;
				inheritFromFrontmatter?: boolean;
			};
			projectConfig?: ProjectConfiguration;
		}>,
	): void {
		const f = settings.fileMetadataInheritance;
		if (f) {
			this.fileFrontmatterInheritanceEnabled = !!(
				f.enabled && f.inheritFromFrontmatter
			);
		}
		if (settings.projectConfig) {
			this.projectConfig = settings.projectConfig;
		}
	}

	/**
	 * Main merge method with enhanced context support
	 */
	async merge(ctx: AugmentContext): Promise<Task[]> {
		// First apply standard augmentation
		let augmentedTasks = ctx.tasks.map((task) =>
			this.augmentTask(task, ctx),
		);

		// Then apply date inheritance for time-only expressions if available
		if (this.dateInheritanceAugmentor) {
			try {
				augmentedTasks =
					await this.dateInheritanceAugmentor.augmentTasksWithDateInheritance(
						augmentedTasks,
						ctx.filePath,
					);
			} catch (error) {
				console.warn(
					"[Augmentor] Date inheritance augmentation failed:",
					error,
				);
				// Continue with standard augmentation if date inheritance fails
			}
		}

		return augmentedTasks;
	}

	/**
	 * Legacy merge method for backward compatibility
	 */
	mergeCompat(ctx: FileContext, tasks: Task[]): Task[] {
		const augmentCtx: AugmentContext = {
			filePath: ctx.filePath,
			fileMeta: ctx.fileMeta,
			projectName: ctx.project?.name,
			projectMeta: ctx.project?.data,
			tasks,
		};

		return tasks.map((task) => this.augmentTask(task, augmentCtx));
	}

	/**
	 * Augment a single task with file and project metadata
	 */
	private augmentTask(task: Task, ctx: AugmentContext): Task {
		const originalMetadata = task.metadata || {};
		const enhancedMetadata = { ...originalMetadata };

		// Special handling for priority: check both task.priority and metadata.priority
		// Priority might be at task root level (from parser) or in metadata
		// IMPORTANT: Once priority is set, it should NOT be overridden by inheritance

		// Debug logging for priority processing

		// First, ensure we have the priority from task-level if it exists
		if (
			(enhancedMetadata.priority === undefined ||
				enhancedMetadata.priority === null) &&
			(task as LegacyPriorityTask).priority !== undefined &&
			(task as LegacyPriorityTask).priority !== null
		) {
			enhancedMetadata.priority = (task as LegacyPriorityTask).priority;
		}

		// Ensure priority is properly converted to numeric format if it exists
		// Clean up null values to undefined for consistency
		if (enhancedMetadata.priority === null) {
			enhancedMetadata.priority = undefined;
		} else if (enhancedMetadata.priority !== undefined) {
			enhancedMetadata.priority = this.convertPriorityValue(
				enhancedMetadata.priority,
			);
		}

		// Apply inheritance for each metadata field
		this.applyScalarInheritance(enhancedMetadata, ctx);
		this.applyArrayInheritance(enhancedMetadata, ctx);
		this.applySpecialFieldRules(enhancedMetadata, ctx);
		this.applyProjectReference(enhancedMetadata, ctx, task.originalMarkdown);

		// Handle subtask inheritance if this is a parent task
		if (
			originalMetadata.children &&
			Array.isArray(originalMetadata.children)
		) {
			this.applySubtaskInheritance(task, enhancedMetadata, ctx);
		}

		return {
			...task,
			metadata: enhancedMetadata,
		};
	}

	/**
	 * Apply scalar field inheritance: task > file > project > default
	 */
	private applyScalarInheritance(
		metadata: Record<string, unknown>,
		ctx: AugmentContext,
	): void {
		const scalarFields = [
			"priority",
			"context",
			"area",
			"estimatedTime",
			"actualTime",
			"useAsDateType",
			"heading",
		];

		for (const field of scalarFields) {
			// Skip if task already has explicit value
			if (metadata[field] !== undefined && metadata[field] !== null) {
				continue;
			}

			// Special handling for priority - NEVER apply default value
			// Priority should only come from task itself, file, or project
			if (field === "priority") {
				// Only check file and project sources, skip default
				for (const source of ["file", "project"]) {
					let value: unknown;

					if (source === "file") {
						value = ctx.fileMeta?.[field];
					} else if (source === "project") {
						value = ctx.projectMeta?.[field];
					}

					if (value !== undefined && value !== null) {
						// Convert priority value to numeric format
						metadata[field] = this.convertPriorityValue(value);
						break;
					}
				}
				// If no priority found, leave it undefined (don't set default)
				continue;
			}

			// Apply inheritance priority for other fields: file > project > default
			for (const source of this.strategy.scalarPriority.slice(1)) {
				// Skip 'task' since we checked above
				let value: unknown;

				switch (source) {
					case "file":
						if (!this.fileFrontmatterInheritanceEnabled) {
							continue; // Skip applying file-level values when inheritance is disabled
						}
						value = ctx.fileMeta?.[field];
						break;
					case "project":
						value = ctx.projectMeta?.[field];
						break;
					case "default":
						value = this.getDefaultValue(field);
						break;
				}

				if (value !== undefined && value !== null) {
					metadata[field] = value;
					break;
				}
			}
		}
	}

	/**
	 * Apply array field inheritance with merge and deduplication
	 */
	private applyArrayInheritance(
		metadata: Record<string, unknown>,
		ctx: AugmentContext,
	): void {
		const arrayFields = ["tags", "dependsOn"];

		for (const field of arrayFields) {
			const taskArray = Array.isArray(metadata[field])
				? (metadata[field] as unknown[])
				: [];
			const fileArrayRaw =
				ctx.fileMeta && Array.isArray(ctx.fileMeta[field])
					? (ctx.fileMeta[field] as unknown[])
					: [];
			const fileArray = this.fileFrontmatterInheritanceEnabled
				? fileArrayRaw
				: [];
			const projectArray =
				ctx.projectMeta &&
				Array.isArray(ctx.projectMeta[field])
					? (ctx.projectMeta[field] as unknown[])
					: [];

			// Normalize tags consistently (ensure leading #) before merging/dedup
			const normalizeIfTags = (arr: unknown[]) => {
				if (field !== "tags") return arr;
				return arr
					.filter((t) => typeof t === "string" && t.trim().length > 0)
					.map((t: string) => this.normalizeTag(t));
			};

			// If user disabled file frontmatter inheritance, do not inherit tags from file or project
			if (field === "tags" && !this.fileFrontmatterInheritanceEnabled) {
				metadata[field] = normalizeIfTags(taskArray);
				continue;
			}

			const taskArrNorm = normalizeIfTags(taskArray);
			const fileArrNorm = normalizeIfTags(fileArray);
			const projectArrNorm = normalizeIfTags(projectArray);

			let mergedArray: unknown[];

			// Merge based on strategy
			switch (this.strategy.arrayMergeStrategy) {
				case "task-first":
					mergedArray = [
						...taskArrNorm,
						...fileArrNorm,
						...projectArrNorm,
					];
					break;
				case "file-first":
					mergedArray = [
						...fileArrNorm,
						...taskArrNorm,
						...projectArrNorm,
					];
					break;
				case "project-first":
					mergedArray = [
						...projectArrNorm,
						...taskArrNorm,
						...fileArrNorm,
					];
					break;
				default:
					mergedArray = [
						...taskArrNorm,
						...fileArrNorm,
						...projectArrNorm,
					];
			}

			// Deduplicate while preserving order
			const deduped = Array.from(new Set(mergedArray));
			metadata[field] = deduped;
		}
	}

	// Normalize a tag to include leading # and trim whitespace
	private normalizeTag(tag: string): string {
		if (typeof tag !== "string") return tag;
		const trimmed = tag.trim();
		if (!trimmed) return trimmed;
		return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
	}

	/**
	 * Apply special field rules for status/completion and recurrence
	 */
	private applySpecialFieldRules(
		metadata: Record<string, unknown>,
		ctx: AugmentContext,
	): void {
		// Status and completion: only from task level (never inherit)
		if (this.strategy.statusCompletionSource === "task-only") {
			// These fields should only come from the task itself, never inherit
			// (No action needed as we don't override existing task values)
		}

		// Recurrence: task explicit priority
		if (this.strategy.recurrenceSource === "task-explicit") {
			// Only use recurrence if explicitly set on task
			if (!metadata.recurrence) {
				// Don't inherit recurrence from file or project
				delete metadata.recurrence;
			}
		}

		// Date fields: inherit only if not already set
		const dateFields = [
			"dueDate",
			"startDate",
			"scheduledDate",
			"createdDate",
		];
		for (const field of dateFields) {
			if (metadata[field] === undefined || metadata[field] === null) {
				// Try file first, then project
				const fileValue = ctx.fileMeta?.[field];
				const projectValue = ctx.projectMeta?.[field];

				if (fileValue !== undefined && fileValue !== null) {
					metadata[field] = fileValue;
				} else if (
					projectValue !== undefined &&
					projectValue !== null
				) {
					metadata[field] = projectValue;
				}
			}
		}
	}

	/**
	 * Apply TgProject reference
	 */
	private applyProjectReference(
		metadata: Record<string, unknown>,
		ctx: AugmentContext,
		originalMarkdown?: string,
	): void {
		// Helper function to get filename without extension from path
		const getFilenameFromPath = (filePath: string): string => {
			const fileName = filePath.split("/").pop() || filePath;
			return fileName.replace(/\.md$/i, "");
		};

		// Derive project name from multiple sources with priority:
		// 1) ctx.projectName (resolver-provided tgProject name)
		// 2) ctx.projectMeta.project
		// 3) ctx.fileMeta.project (frontmatter) - new fallback to avoid losing projects
		const projectFromMeta =
			typeof ctx.projectMeta?.project === "string" &&
			ctx.projectMeta.project.trim()
				? ctx.projectMeta.project.trim()
				: undefined;

		// Handle project from frontmatter - support boolean true (use filename)
		let projectFromFrontmatter: string | undefined;
		if (ctx.fileMeta?.project === true && ctx.filePath) {
			// Boolean true means use filename as project name
			projectFromFrontmatter = getFilenameFromPath(ctx.filePath);
		} else if (
			typeof ctx.fileMeta?.project === "string" &&
			ctx.fileMeta.project.trim()
		) {
			projectFromFrontmatter = ctx.fileMeta.project.trim();
		}

		// Also consider configured metadataKey in frontmatter (e.g., projectName)
		const metadataKeyFromConfig =
			this.projectConfig?.metadataConfig?.metadataKey;
		let projectFromMetadataKey: string | undefined;
		if (
			metadataKeyFromConfig &&
			ctx.fileMeta?.[metadataKeyFromConfig] !== undefined
		) {
			const metadataValue = ctx.fileMeta[metadataKeyFromConfig];
			// Handle boolean true: use filename as project name
			if (metadataValue === true && ctx.filePath) {
				projectFromMetadataKey = getFilenameFromPath(ctx.filePath);
			} else if (
				typeof metadataValue === "string" &&
				metadataValue.trim().length > 0
			) {
				projectFromMetadataKey = metadataValue.trim();
			}
		}

		let effectiveProjectName =
			ctx.projectName ||
			projectFromMeta ||
			projectFromMetadataKey ||
			projectFromFrontmatter;

		// Normalize effectiveProjectName to string: handle arrays (take first element), non-strings, etc.
		if (effectiveProjectName) {
			if (Array.isArray(effectiveProjectName)) {
				effectiveProjectName =
					effectiveProjectName[0]?.toString() || undefined;
			} else if (typeof effectiveProjectName !== "string") {
				effectiveProjectName = String(effectiveProjectName);
			}
		}

		// A `#project/...` tag cannot hold spaces, so the tasks-format write path
		// stores "My Project" as `#project/My-Project`. When a task's tag is just
		// that tag form of the project detected for its file, keep the detected
		// name so both resolve to the same project.
		if (
			effectiveProjectName &&
			typeof metadata.project === "string" &&
			metadata.project !== effectiveProjectName &&
			metadata.project === toProjectTagValue(effectiveProjectName) &&
			this.hasProjectTag(originalMarkdown, metadata.project)
		) {
			metadata.project = effectiveProjectName;
		}

		// Set project name if not already set
		if (!metadata.project && effectiveProjectName) {
			metadata.project = effectiveProjectName;
		}

		// If tgProject missing but metadataKey-derived value exists, synthesize tgProject now
		if (!metadata.tgProject && projectFromMetadataKey) {
			const metadataKeyProject: TgProject = {
				type: "metadata",
				name: projectFromMetadataKey,
				source: metadataKeyFromConfig || "metadata",
				readonly: true,
			};
			metadata.tgProject = metadataKeyProject;
		}

		// Set TgProject if project metadata is available
		// Prefer resolver-provided tgProject; otherwise synthesize from available context
		if (ctx.projectMeta) {
			// Only set from ctx.projectMeta when task doesn't already have a tgProject
			if (ctx.projectMeta.tgProject && !metadata.tgProject) {
				metadata.tgProject = ctx.projectMeta.tgProject;
			} else if (effectiveProjectName && !metadata.tgProject) {
				// Infer type/source when resolver didn't provide tgProject
				const inferredType: TgProject["type"] = ctx.projectMeta
					.configSource
					? "config"
					: "metadata";
				const inferredProject = {
					type: inferredType,
					name: effectiveProjectName,
					source:
						ctx.projectMeta.source ||
						ctx.projectMeta.configSource ||
						"unknown",
					readonly: ctx.projectMeta.readonly || true,
				} as TgProject;
				metadata.tgProject = inferredProject;
			}
		}

		// 2) If neither project nor tgProject are set, but we do have frontmatter project
		//    then set both from frontmatter to restore project recognition/counting
		if (
			!metadata.project &&
			!metadata.tgProject &&
			projectFromFrontmatter
		) {
			metadata.project = projectFromFrontmatter;
			const frontmatterProject: TgProject = {
				type: "metadata",
				name: projectFromFrontmatter,
				source: "frontmatter",
				readonly: true,
			};
			metadata.tgProject = frontmatterProject;
		}
	}

	/**
	 * Whether the task line carries `value` as a `#<prefix>/<value>` tag
	 * (as opposed to e.g. a `[project:: value]` field, which keeps spaces).
	 */
	private hasProjectTag(
		originalMarkdown: string | undefined,
		value: string,
	): boolean {
		if (!originalMarkdown) return false;
		const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		return new RegExp(`#[^\\s#]*/${escaped}(?!\\S)`).test(originalMarkdown);
	}

	/**
	 * Apply subtask inheritance based on per-key control
	 */
	private applySubtaskInheritance(
		parentTask: Task,
		parentMetadata: Record<string, unknown>,
		ctx: AugmentContext,
	): void {
		// This would typically involve finding child tasks and applying inheritance
		// For now, we'll store the inheritance rules on the parent for child processing
		parentMetadata._subtaskInheritanceRules =
			this.strategy.subtaskInheritance;
	}

	/**
	 * Convert priority value to consistent numeric format
	 */
	private convertPriorityValue(value: unknown): number | undefined {
		if (value === undefined || value === null || value === "") {
			return undefined;
		}

		// If it's already a number, return it
		if (typeof value === "number") {
			return value;
		}

		// If it's a string, try to convert
		const strValue = stringifyValue(value);

		// Priority mapping for text and emoji values
		const priorityMap: Record<string, number> = {
			// Text priorities
			highest: 5,
			high: 4,
			medium: 3,
			low: 2,
			lowest: 1,
			urgent: 5,
			critical: 5,
			important: 4,
			normal: 3,
			moderate: 3,
			minor: 2,
			trivial: 1,
			// Emoji priorities (Tasks plugin compatible)
			"🔺": 5,
			"⏫": 4,
			"🔼": 3,
			"🔽": 2,
			"⏬️": 1,
			"⏬": 1,
		};

		// Try numeric conversion first
		const numericValue = parseInt(strValue, 10);
		if (!isNaN(numericValue) && numericValue >= 1 && numericValue <= 5) {
			return numericValue;
		}

		// Try priority mapping (including emojis)
		const mappedPriority =
			priorityMap[strValue.toLowerCase()] || priorityMap[strValue];
		if (mappedPriority !== undefined) {
			return mappedPriority;
		}

		// If we can't convert, return undefined to avoid setting invalid values
		return undefined;
	}

	/**
	 * Get default value for a field
	 */
	private getDefaultValue(field: string): unknown {
		const defaults: Record<string, unknown> = {
			// Don't set default priority for now - it should come from parser
			// If we need to add it back, we should check if task already has priority elsewhere
			tags: [],
			dependsOn: [],
			estimatedTime: undefined,
			actualTime: undefined,
			useAsDateType: "due",
		};

		return defaults[field];
	}

	/**
	 * Update inheritance strategy
	 */
	updateStrategy(strategy: Partial<InheritanceStrategy>): void {
		this.strategy = { ...this.strategy, ...strategy };
	}

	/**
	 * Get current inheritance strategy
	 */
	getStrategy(): InheritanceStrategy {
		return { ...this.strategy };
	}

	/**
	 * Process inheritance for a specific field type
	 */
	processFieldInheritance(
		field: string,
		taskValue: unknown,
		fileValue: unknown,
		projectValue: unknown,
	): unknown {
		// Handle arrays specially
		if (
			Array.isArray(taskValue) ||
			Array.isArray(fileValue) ||
			Array.isArray(projectValue)
		) {
			const taskArray = Array.isArray(taskValue) ? taskValue : [];
			const fileArray = Array.isArray(fileValue) ? fileValue : [];
			const projectArray = Array.isArray(projectValue)
				? projectValue
				: [];

			let merged: unknown[];
			switch (this.strategy.arrayMergeStrategy) {
				case "task-first":
					merged = [...taskArray, ...fileArray, ...projectArray];
					break;
				case "file-first":
					merged = [...fileArray, ...taskArray, ...projectArray];
					break;
				case "project-first":
					merged = [...projectArray, ...taskArray, ...fileArray];
					break;
				default:
					merged = [...taskArray, ...fileArray, ...projectArray];
			}

			return Array.from(new Set(merged));
		}

		// Handle scalars with priority order
		for (const source of this.strategy.scalarPriority) {
			let value: unknown;
			switch (source) {
				case "task":
					value = taskValue;
					break;
				case "file":
					value = fileValue;
					break;
				case "project":
					value = projectValue;
					break;
				case "default":
					value = this.getDefaultValue(field);
					break;
			}

			if (value !== undefined && value !== null) {
				return value;
			}
		}

		return undefined;
	}
}
