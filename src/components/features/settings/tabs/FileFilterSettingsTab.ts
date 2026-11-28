import { Setting, Notice, setIcon, DropdownComponent, debounce } from "obsidian";
import { TaskProgressBarSettingTab } from "@/setting";
import { t } from "@/translations/helper";
import { FilterMode, FileFilterRule } from "@/common/setting-definition";
import {
	FolderSuggest,
	SimpleFileSuggest as FileSuggest,
} from "@/components/ui/inputs/AutoComplete";
import "@/styles/file-filter-settings.scss";

export function renderFileFilterSettingsTab(
	settingTab: TaskProgressBarSettingTab,
	containerEl: HTMLElement
) {
	new Setting(containerEl).setName(t("File Filter")).setHeading();

	new Setting(containerEl)
		.setName(t("Enable File Filter"))
		.setDesc(
			t(
				"Toggle this to enable file and folder filtering during task indexing. This can significantly improve performance for large vaults."
			)
		)
		.addToggle((toggle) =>
			toggle
				.setValue(settingTab.plugin.settings.fileFilter.enabled)
				.onChange(async (value) => {
					settingTab.plugin.settings.fileFilter.enabled = value;
					// Apply settings via orchestrator (incremental) to avoid full rebuilds
					settingTab.applySettingsUpdate();
					// Refresh the settings display immediately to show/hide relevant options
					containerEl.empty();
					renderFileFilterSettingsTab(settingTab, containerEl);
				})
		);

	if (!settingTab.plugin.settings.fileFilter.enabled) return;

	// Filter mode selection
	new Setting(containerEl)
		.setName(t("File Filter Mode"))
		.setDesc(
			t(
				"Choose whether to include only specified files/folders (whitelist) or exclude them (blacklist)"
			)
		)
		.addDropdown((dropdown) =>
			dropdown
				.addOption(FilterMode.WHITELIST, t("Whitelist (Include only)"))
				.addOption(FilterMode.BLACKLIST, t("Blacklist (Exclude)"))
				.setValue(settingTab.plugin.settings.fileFilter.mode)
				.onChange(async (value: FilterMode) => {
					settingTab.plugin.settings.fileFilter.mode = value;
					debouncedApplySettingsUpdate();
					// File filter configuration is now handled by dataflow
					debouncedUpdateStats();
				})
		);

	// Filter scope selection has been deprecated; use per-rule scope instead
	// This block intentionally left as a no-op to maintain layout spacing.

	// Filter rules section
	new Setting(containerEl)
		.setName(t("File Filter Rules"))
		.setDesc(
			t(
				"Configure which files and folders to include or exclude from task indexing"
			)
		);

	// Container for filter rules
	const rulesContainer = containerEl.createDiv({
		cls: "file-filter-rules-container",
	});

	// Function to render all rules
	const renderRules = () => {
		rulesContainer.empty();

		settingTab.plugin.settings.fileFilter.rules.forEach((rule, index) => {
			const ruleContainer = rulesContainer.createDiv({
				cls: "file-filter-rule",
			});

			// Rule type dropdown
			const typeContainer = ruleContainer.createDiv({
				cls: "file-filter-rule-type",
			});
			typeContainer.createEl("label", { text: t("Type:") });

			new DropdownComponent(typeContainer)
				.addOption("file", t("File"))
				.addOption("folder", t("Folder"))
				.addOption("pattern", t("Pattern"))
				.setValue(rule.type)
				.onChange(async (value: "file" | "folder" | "pattern") => {
					rule.type = value;
					debouncedApplySettingsUpdate();
					// File filter configuration is now handled by dataflow
					debouncedUpdateStats();
					// Re-render rules to update suggest components
					renderRules();
				});

			// Rule scope dropdown (per-rule)
			const scopeContainer = ruleContainer.createDiv({
				cls: "file-filter-rule-scope",
			});
			scopeContainer.createEl("label", { text: t("Scope:") });
			new DropdownComponent(scopeContainer)
				.addOption("both", t("Both"))
				.addOption("inline", t("Inline"))
				.addOption("file", t("File"))
				.setValue((rule as any).scope || "both")
				.onChange(async (value: "both" | "inline" | "file") => {
					(rule as any).scope = value;
					debouncedApplySettingsUpdate();
					debouncedUpdateStats();
				});

			// Path input
			const pathContainer = ruleContainer.createDiv({
				cls: "file-filter-rule-path",
			});
			pathContainer.createEl("label", { text: t("Path:") });

			const pathInput = pathContainer.createEl("input", {
				type: "text",
				value: rule.path,
				placeholder:
					rule.type === "pattern"
						? "*.tmp, temp/*"
						: rule.type === "folder"
						? "path/to/folder"
						: "path/to/file.md",
			});

			// Add appropriate suggest based on rule type
			if (rule.type === "folder") {
				new FolderSuggest(
					settingTab.app,
					pathInput,
					settingTab.plugin,
					"single"
				);
			} else if (rule.type === "file") {
				new FileSuggest(pathInput, settingTab.plugin, (file) => {
					rule.path = file.path;
					pathInput.value = file.path;
					debouncedApplySettingsUpdate();
					// File filter configuration is now handled by dataflow
					debouncedUpdateStats();
				});
			}

			pathInput.addEventListener("input", async () => {
				rule.path = pathInput.value;
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				debouncedUpdateStats();
			});

			// Enabled toggle
			const enabledContainer = ruleContainer.createDiv({
				cls: "file-filter-rule-enabled",
			});
			enabledContainer.createEl("label", { text: t("Enabled:") });

			const enabledCheckbox = enabledContainer.createEl("input", {
				type: "checkbox",
			});
			enabledCheckbox.checked = rule.enabled;

			enabledCheckbox.addEventListener("change", async () => {
				rule.enabled = enabledCheckbox.checked;
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				debouncedUpdateStats();
			});

			// Delete button
			const deleteButton = ruleContainer.createEl("button", {
				cls: "file-filter-rule-delete mod-destructive",
			});
			setIcon(deleteButton, "trash");
			deleteButton.title = t("Delete rule");

			deleteButton.addEventListener("click", async () => {
				settingTab.plugin.settings.fileFilter.rules.splice(index, 1);
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				renderRules();
				debouncedUpdateStats();
			});
		});
	};

	// Add rule button
	const addRuleContainer = containerEl.createDiv({
		cls: "file-filter-add-rule",
	});

	new Setting(addRuleContainer)
		.setName(t("Add Filter Rule"))
		.addButton((button) =>
			button.setButtonText(t("Add File Rule")).onClick(async () => {
				const newRule: FileFilterRule = {
					type: "file",
					path: "",
					enabled: true,
				};
				settingTab.plugin.settings.fileFilter.rules.push(newRule);
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				renderRules();
				debouncedUpdateStats();
			})
		)
		.addButton((button) =>
			button.setButtonText(t("Add Folder Rule")).onClick(async () => {
				const newRule: FileFilterRule = {
					type: "folder",
					path: "",
					enabled: true,
				};
				settingTab.plugin.settings.fileFilter.rules.push(newRule);
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				renderRules();
				debouncedUpdateStats();
			})
		)
		.addButton((button) =>
			button.setButtonText(t("Add Pattern Rule")).onClick(async () => {
				const newRule: FileFilterRule = {
					type: "pattern",
					path: "",
					enabled: true,
				};
				settingTab.plugin.settings.fileFilter.rules.push(newRule);
				debouncedApplySettingsUpdate();
				// File filter configuration is now handled by dataflow
				renderRules();
				debouncedUpdateStats();
			})
		);

	// Manual refresh button for statistics

	new Setting(containerEl)
		.setName(t("Refresh Statistics"))
		.setDesc(t("Manually refresh filter statistics to see current data"))
		.addButton((button) =>
			button.setButtonText(t("Refresh")).onClick(() => {
				button.setDisabled(true);
				button.setButtonText(t("Refreshing..."));

				// Add visual feedback
				window.setTimeout(() => {
					updateStats();
					button.setDisabled(false);
					button.setButtonText(t("Refresh"));
				}, 100);
			})
		);

	// Filter statistics
	const statsContainer = containerEl.createDiv({
		cls: "file-filter-stats",
	});

	// Debounced apply of settings update to avoid heavy rebuilds on rapid edits
	const debouncedApplySettingsUpdate = debounce(
		() => settingTab.applySettingsUpdate(),
		300,
		true
	);

	// Create debounced version of updateStats to avoid excessive calls
	const debouncedUpdateStats = debounce(
		() => updateStats(),
		200,
		true
	);

	const updateStats = () => {
		try {
			// TODO: Get file filter stats from dataflow when available
			const stats = {
				rulesCount: settingTab.plugin.settings.fileFilter.rules.filter(
					(r) => r.enabled
				).length,
				cacheSize: 0,
				processedFiles: 0,
				filteredFiles: 0,
			};

			// Clear existing content
			statsContainer.empty();

			// Active Rules stat
			const activeRulesStat = statsContainer.createDiv({
				cls: "file-filter-stat",
			});
			activeRulesStat.createSpan({
				cls: "stat-label",
				text: `${t("Active Rules")}:`,
			});
			activeRulesStat.createSpan({
				cls: "stat-value",
				text: stats.rulesCount.toString(),
			});

			// Cache Size stat
			const cacheSizeStat = statsContainer.createDiv({
				cls: "file-filter-stat",
			});
			cacheSizeStat.createSpan({
				cls: "stat-label",
				text: `${t("Cache Size")}:`,
			});
			cacheSizeStat.createSpan({
				cls: "stat-value",
				text: stats.cacheSize.toString(),
			});

			// Status stat
			const statusStat = statsContainer.createDiv({
				cls: "file-filter-stat",
			});
			statusStat.createSpan({
				cls: "stat-label",
				text: `${t("Status")}:`,
			});
			statusStat.createSpan({
				cls: "stat-value",
				text: settingTab.plugin.settings.fileFilter.enabled
					? t("Enabled")
					: t("Disabled"),
			});
		} catch (error) {
			console.error("Error updating filter statistics:", error);
			statsContainer.empty();
			const errorStat = statsContainer.createDiv({
				cls: "file-filter-stat error",
			});
			errorStat.createSpan({
				cls: "stat-label",
				text: t("Error loading statistics"),
			});
		}
	};

	// Initial render
	renderRules();
	updateStats();

	// Update stats periodically
	const statsInterval = window.setInterval(updateStats, 5000);

	// Clean up interval when container is removed
	const observer = new MutationObserver((mutations) => {
		mutations.forEach((mutation) => {
			mutation.removedNodes.forEach((node) => {
				if (
					node === containerEl ||
					(node as Element)?.contains?.(containerEl)
				) {
					window.clearInterval(statsInterval);
					observer.disconnect();
				}
			});
		});
	});

	if (containerEl.parentNode) {
		observer.observe(containerEl.parentNode, {
			childList: true,
			subtree: true,
		});
	}
}
