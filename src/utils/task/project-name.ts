/**
 * Shared project name helpers.
 *
 * Project values reach a task from many sources (`#project/...` tags,
 * `[project:: ...]` fields, frontmatter, path mappings, project detection,
 * File Source tasks, the editing UI). These helpers give every source the same
 * normalisation and the same notion of project identity.
 */

import type { Task, TgProject } from "@/types/task";

/**
 * Normalise a raw project value to the string stored on `task.metadata.project`.
 *
 * - strings are trimmed; blank strings yield `undefined`
 * - finite numbers are stringified (frontmatter `project: 2024`)
 * - arrays yield their first usable entry (frontmatter lists, `[[Link]]`)
 * - booleans, null, objects and anything else yield `undefined`
 *
 * `project: true` ("use the file name") needs the file path, so callers that
 * support it resolve it before calling this helper.
 */
export function normalizeProjectName(value: unknown): string | undefined {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed.length > 0 ? trimmed : undefined;
	}
	if (typeof value === "number") {
		return Number.isFinite(value) ? String(value) : undefined;
	}
	if (Array.isArray(value)) {
		for (const item of value) {
			const name = normalizeProjectName(item);
			if (name) return name;
		}
	}
	return undefined;
}

/**
 * Return the task with `metadata.project` and `metadata.tgProject.name`
 * normalised via {@link normalizeProjectName}. Unusable values are removed.
 * The original task is returned unchanged (same reference) when nothing needs
 * normalising; otherwise a shallow copy is returned.
 */
export function normalizeTaskProject<T extends Task>(task: T): T {
	const metadata = task?.metadata as unknown as
		| Record<string, unknown>
		| undefined;
	if (!metadata) return task;

	const rawProject = metadata.project;
	const project =
		rawProject === undefined ? undefined : normalizeProjectName(rawProject);

	const rawTgProject = metadata.tgProject;
	let tgProject: unknown = rawTgProject;
	if (rawTgProject !== undefined) {
		const current =
			rawTgProject && typeof rawTgProject === "object"
				? (rawTgProject as TgProject)
				: undefined;
		const name = current ? normalizeProjectName(current.name) : undefined;
		tgProject =
			!current || !name
				? undefined
				: name === current.name
					? current
					: { ...current, name };
	}

	if (project === rawProject && tgProject === rawTgProject) {
		return task;
	}

	const nextMetadata: Record<string, unknown> = { ...metadata };
	if (project === undefined) {
		delete nextMetadata.project;
	} else {
		nextMetadata.project = project;
	}
	if (tgProject === undefined) {
		delete nextMetadata.tgProject;
	} else {
		nextMetadata.tgProject = tgProject;
	}
	return { ...task, metadata: nextMetadata };
}

/**
 * Tag form of a project name, as written by the tasks-format write path.
 * Tags cannot contain whitespace, so `My Project` is written as
 * `#project/My-Project`.
 */
export function toProjectTagValue(name: string): string {
	return name.trim().replace(/\s+/g, "-");
}
