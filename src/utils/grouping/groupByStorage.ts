/**
 * localStorage utilities for Group By configuration
 */

import type { App } from "obsidian";
import { GroupByDimension } from "@/types/groupBy";
import { loadLocalStorageWithLegacy } from "@/utils/local-storage-migration";

const STORAGE_KEY_PREFIX = "task-genius-groupby";
const STORAGE_KEY_EXPANDED_PREFIX = "task-genius-group-expanded";

/**
 * Get the Group By dimension for a specific view
 */
export function getGroupByConfig(app: App, viewId: string): GroupByDimension {
	const key = `${STORAGE_KEY_PREFIX}-${viewId}`;
	const stored = loadLocalStorageWithLegacy(app, key);

	if (!stored) {
		return "none";
	}

	// Validate that the stored value is a valid GroupByDimension
	const validDimensions: GroupByDimension[] = [
		"none",
		"filePath",
		"dueDate",
		"priority",
		"project",
		"tags",
		"status",
	];

	if (validDimensions.includes(stored as GroupByDimension)) {
		return stored as GroupByDimension;
	}

	return "none";
}

/**
 * Set the Group By dimension for a specific view
 */
export function setGroupByConfig(
	app: App,
	viewId: string,
	dimension: GroupByDimension
): void {
	const key = `${STORAGE_KEY_PREFIX}-${viewId}`;
	app.saveLocalStorage(key, dimension);
}

/**
 * Clear the Group By configuration for a specific view
 */
export function clearGroupByConfig(app: App, viewId: string): void {
	const key = `${STORAGE_KEY_PREFIX}-${viewId}`;
	app.saveLocalStorage(key, null);
}

/**
 * Get the expanded state for a specific group
 * @param viewId - View identifier
 * @param groupKey - Unique key for the group
 * @returns true if expanded, false if collapsed (default: false)
 */
export function getGroupExpandedState(
	app: App,
	viewId: string,
	groupKey: string
): boolean {
	const key = `${STORAGE_KEY_EXPANDED_PREFIX}-${viewId}-${groupKey}`;
	const stored = loadLocalStorageWithLegacy(app, key);

	if (stored === null) {
		return false; // Default: collapsed
	}

	return stored === "true";
}

/**
 * Set the expanded state for a specific group
 * @param viewId - View identifier
 * @param groupKey - Unique key for the group
 * @param isExpanded - Whether the group is expanded
 */
export function setGroupExpandedState(
	app: App,
	viewId: string,
	groupKey: string,
	isExpanded: boolean
): void {
	const key = `${STORAGE_KEY_EXPANDED_PREFIX}-${viewId}-${groupKey}`;
	app.saveLocalStorage(key, isExpanded ? "true" : "false");
}
