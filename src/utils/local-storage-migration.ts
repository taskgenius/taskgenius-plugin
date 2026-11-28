import type { App } from "obsidian";

/**
 * Load a string saved with `app.saveLocalStorage`, which is scoped to the
 * current vault.
 *
 * Older versions kept some keys in the global localStorage that every vault
 * shares. When this vault has no value yet, a global value under the same key
 * is moved over once (saved for this vault, then removed), so the preference
 * survives the update.
 */
export function loadLocalStorageWithLegacy(
	app: App,
	key: string,
): string | null {
	const value: unknown = app.loadLocalStorage(key);
	if (value !== null && value !== undefined) {
		return typeof value === "string" ? value : null;
	}

	// The legacy value lives in the global storage, outside the vault scope.
	const legacy = window.localStorage.getItem(key);
	if (legacy !== null) {
		app.saveLocalStorage(key, legacy);
		window.localStorage.removeItem(key);
	}
	return legacy;
}
