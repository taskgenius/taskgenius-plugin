import { Component, MarkdownRenderer, Notice, setIcon, Setting } from "obsidian";
import { TaskProgressBarSettingTab } from "@/setting";
import { t } from "@/translations/helper";
import { ConfirmModal } from "@/components/ui/modals/ConfirmModal";
import { DEFAULT_SETTINGS } from "@/common/setting-definition";
import {
	extractVersionSection,
	isBetaVersion,
} from "@/utils/changelog-startup";
import { toUserFacingChangelog } from "@/utils/changelog-filter";

/** Owns the rendered changelog markdown; replaced each time the tab renders. */
let changelogComponent: Component | null = null;

/** "What's new" for the installed version: its changelog section, scrollable. */
function renderChangelogSection(
	settingTab: TaskProgressBarSettingTab,
	containerEl: HTMLElement,
) {
	const plugin = settingTab.plugin;
	const version = plugin.manifest.version;

	new Setting(containerEl)
		.setName(t("What's new in v{{version}}", { interpolation: { version } }))
		.setHeading()
		.addButton((button) =>
			button
				.setButtonText(t("Open in a tab"))
				.onClick(() => plugin.openChangelog()),
		);

	const body = containerEl.createDiv({
		cls: "tg-changelog-body tg-about-changelog",
	});
	body.createDiv({
		cls: "tg-about-changelog-status",
		text: t("Loading changelog..."),
	});

	if (changelogComponent) plugin.removeChild(changelogComponent);
	const component = plugin.addChild(new Component());
	changelogComponent = component;

	void (async () => {
		const data = await plugin.changelogManager?.getChangelog(
			version,
			isBetaVersion(version),
		);
		if (!body.isConnected) return; // the tab was re-rendered meanwhile
		body.empty();
		if (!data) {
			body.createDiv({
				cls: "tg-about-changelog-status",
				text: t("Failed to load changelog."),
			});
			return;
		}
		const markdown = toUserFacingChangelog(
			extractVersionSection(data.markdown, version),
		);
		if (!markdown) {
			body.createDiv({
				cls: "tg-about-changelog-status",
				text: t("No user-facing changes in this version."),
			});
			return;
		}
		await MarkdownRenderer.render(plugin.app, markdown, body, "", component);
	})();
}

export function renderAboutSettingsTab(
	settingTab: TaskProgressBarSettingTab,
	containerEl: HTMLElement
) {
	new Setting(containerEl).setName(t("About") + " Task Genius").setHeading();

	new Setting(containerEl)
		.setName(t("Version"))
		.setDesc(`Task Genius v${settingTab.plugin.manifest.version}`);

	new Setting(containerEl)
		.setName(t("Changelog"))
		.setDesc(t("Show changelog after plugin updates"))
		.addToggle((toggle) => {
			toggle
				.setValue(settingTab.plugin.settings.changelog.enabled)
				.onChange(async (value) => {
					settingTab.plugin.settings.changelog.enabled = value;
					await settingTab.plugin.saveSettings();
				});
		});

	renderChangelogSection(settingTab, containerEl);

	const donateSetting = new Setting(containerEl)
		.setName(t("Donate"))
		.setDesc(
			t(
				"If you like this plugin, consider donating to support continued development:"
			)
		);
	donateSetting.controlEl
		.createEl("a", { href: "https://www.buymeacoffee.com/boninall" })
		.createEl("img", {
			attr: {
				src: "https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=&slug=boninall&button_colour=6495ED&font_colour=ffffff&font_family=Inter&outline_colour=000000&coffee_colour=FFDD00",
			},
		});

	new Setting(containerEl)
		.setName(t("Documentation"))
		.setDesc(t("View the documentation for this plugin"))
		.addButton((button) => {
			button.setButtonText(t("Open Documentation")).onClick(() => {
				window.open("https://taskgenius.md/docs/getting-started");
			});
		});

	new Setting(containerEl)
		.setName(t("Reset All Settings"))
		.setDesc(t("Reset all settings to their default values"))
		.addButton((button) => {
			button
				.setButtonText(t("Reset Settings"))
				.setIcon("refresh-cw")
				.setWarning()
				.onClick(() => {
					new ConfirmModal(settingTab.plugin, {
						title: t("Reset All Settings"),
						message: t(
							"Are you sure you want to reset all settings to their default values?\n\nThis action cannot be undone."
						),
						confirmText: t("Reset"),
						cancelText: t("Cancel"),
						onConfirm: (confirmed) => void (async () => {
							if (confirmed) {
								// Reset all settings to defaults
								settingTab.plugin.settings = Object.assign(
									{},
									DEFAULT_SETTINGS
								);
								await settingTab.plugin.saveSettings();

								// Refresh the settings display
								settingTab.display();

								// Show success notice
								new Notice(
									t(
										"All settings have been reset to their default values"
									)
								);
							}
						})(),
					}).open();
				});
		});

	new Setting(containerEl)
		.setName(t("Discord"))
		.setDesc(t("Chat with us"))
		.addButton((button) => {
			button.setButtonText(t("Open Discord")).onClick(() => {
				window.open("https://discord.gg/ARR2rHHX6b");
			});
		});

	const descFragment = createFragment();
	descFragment.createSpan(
		{
			cls: "tg-icons-desc",
		},
		(el) => {
			el.setText(t("Task Genius icons are designed by"));
		}
	);
	descFragment.createEl(
		"a",
		{
			href: "https://github.com/jsmorabito",
			attr: {
				target: "_blank",
				rel: "noopener noreferrer",
			},
		},
		(el) => {
			el.setText(" @Jsmorabito");
		}
	);

	// Task Genius Icons Settings
	new Setting(containerEl)
		.setName(t("Task Genius Icons"))
		.setDesc(descFragment)
		.setHeading();

	containerEl.createDiv(
		{
			cls: "tg-icons-container",
		},
		(el) => {
			for (const status of Object.keys(
				settingTab.plugin.settings.taskStatuses
			)) {
				const iconEl = el.createSpan();
				setIcon(iconEl, status);
			}
			const tgIconEl = el.createSpan();
			setIcon(tgIconEl, "task-genius");
		}
	);
}
