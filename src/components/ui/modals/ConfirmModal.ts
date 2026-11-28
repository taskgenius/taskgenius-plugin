import {
	App,
	ButtonComponent,
	Component,
	Modal,
	MarkdownRenderer,
} from "obsidian";
import "@/styles/modal.scss";

export class ConfirmModal extends Modal {
	// Owns what the rendered markdown registers; unloaded when the modal closes
	private component = new Component();

	constructor(
		plugin: { app: App },
		public params: {
			title: string;
			message: string;
			confirmText: string;
			cancelText: string;
			onConfirm: (confirmed: boolean) => void;
		}
	) {
		super(plugin.app);
	}

	async onOpen() {
		this.component.load();
		this.titleEl.setText(this.params.title);

		// Check if message contains newlines to determine if Markdown rendering is needed
		if (this.params.message.includes('\n')) {
			// Use MarkdownRenderer for multi-line content
			await MarkdownRenderer.render(
				this.app,
				this.params.message,
				this.contentEl,
				'',
				this.component
			);
		} else {
			// Use setText for single-line content
			this.contentEl.setText(this.params.message);
		}

		const buttonsContainer = this.contentEl.createDiv({
			cls: "confirm-modal-buttons",
		});

		new ButtonComponent(buttonsContainer)
			.setButtonText(this.params.cancelText)
			.onClick(() => {
				this.params.onConfirm(false);
				this.close();
			});

		new ButtonComponent(buttonsContainer)
			.setButtonText(this.params.confirmText)
			.setCta()
			.onClick(() => {
				this.params.onConfirm(true);
				this.close();
			});
	}

	onClose() {
		this.contentEl.empty();
		this.component.unload();
	}
}

/**
 * Ask for confirmation in a ConfirmModal, in place of window.confirm().
 * Resolves to true when confirmed, false when cancelled or dismissed.
 */
export function confirmWithModal(
	app: App,
	params: Omit<ConfirmModal["params"], "onConfirm">
): Promise<boolean> {
	return new Promise((resolve) => {
		new (class extends ConfirmModal {
			onClose() {
				super.onClose();
				resolve(false); // no-op once a button was chosen
			}
		})({ app }, { ...params, onConfirm: resolve }).open();
	});
}
