/**
 * Bulk Date Offset Modal
 * Modal for postponing/advancing dates by a relative offset for bulk operations
 */

import { App, Modal, ButtonComponent } from "obsidian";
import type TaskProgressBarPlugin from "@/index";

interface DateOffset {
	label: string;
	days: number;
}

const PRESET_OFFSETS: DateOffset[] = [
	{ label: "Tomorrow", days: 1 },
	{ label: "+3 days", days: 3 },
	{ label: "+5 days", days: 5 },
	{ label: "+1 week", days: 7 },
	{ label: "+2 weeks", days: 14 },
	{ label: "+1 month", days: 30 },
];

export class BulkDateOffsetModal extends Modal {
	public onOffsetSelected: ((offsetDays: number) => void) | null = null;
	private plugin: TaskProgressBarPlugin;
	private dateType: "dueDate" | "startDate" | "scheduledDate";

	constructor(
		app: App,
		plugin: TaskProgressBarPlugin,
		dateType: "dueDate" | "startDate" | "scheduledDate"
	) {
		super(app);
		this.plugin = plugin;
		this.dateType = dateType;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("bulk-date-offset-modal");

		// Add title
		contentEl.createEl("h3", {
			text: `Postpone ${this.dateType} for selected tasks`,
			cls: "bulk-date-modal-title",
		});

		// Add description
		contentEl.createEl("p", {
			text: "Choose how many days to postpone the selected tasks:",
			cls: "modal-description",
		});

		// Create button container
		const buttonContainer = contentEl.createDiv({
			cls: "bulk-offset-button-container",
		});

		// Add preset offset buttons
		PRESET_OFFSETS.forEach((offset) => {
			new ButtonComponent(buttonContainer)
				.setButtonText(offset.label)
				.setCta()
				.onClick(() => {
					if (this.onOffsetSelected) {
						this.onOffsetSelected(offset.days);
					}
					this.close();
				});
		});

		// Add custom input section
		const customSection = contentEl.createDiv({
			cls: "bulk-offset-custom-section",
		});

		const customLabel = customSection.createEl("label", {
			text: "Custom offset (days):",
		});
		// customLabel.style.display = "block";
		customLabel.show();

		const customInputContainer = customSection.createDiv({
			cls: "bulk-offset-custom-input-container",
		});

		const customInput = customInputContainer.createEl("input", {
			type: "number",
			placeholder: "Enter days",
		});
		customInput.value = "1";
		customInput.min = "-365";
		customInput.max = "365";

		new ButtonComponent(customInputContainer)
			.setButtonText("Apply")
			.setCta()
			.onClick(() => {
				const days = parseInt(customInput.value) || 0;
				if (days !== 0) {
					if (this.onOffsetSelected) {
						this.onOffsetSelected(days);
					}
					this.close();
				}
			});
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}
