/**
 * #372: the "Add filter" dropdown must open in the window that holds the
 * view (a pop-out window), not in the main window.
 */
jest.mock("@/translations/helper", () => ({ t: (key: string) => key }));

import { FilterDropdown } from "@/components/features/task/filter/in-view/filter-dropdown";

// Minimal Obsidian DOM helpers used by FilterDropdown
function installDomHelpers() {
	const proto = HTMLElement.prototype as any;
	const create = function (
		this: HTMLElement | null,
		tag: string,
		o: any = {},
	): HTMLElement {
		const doc = this?.ownerDocument ?? document;
		const el = doc.createElement(tag) as any;
		if (o.cls) el.className = o.cls;
		if (o.text) el.textContent = o.text;
		if (o.type) el.type = o.type;
		for (const [k, v] of Object.entries(o.attr ?? {})) {
			el.setAttribute(k, String(v));
		}
		this?.appendChild(el);
		return el;
	};
	proto.createEl = function (tag: string, o?: any) {
		return create.call(this, tag, o);
	};
	proto.createDiv = function (o?: any) {
		return create.call(this, "div", o);
	};
	proto.createSpan = function (o?: any) {
		return create.call(this, "span", o);
	};
	proto.empty = function () {
		this.innerHTML = "";
	};
	proto.setAttr = function (k: string, v: any) {
		this.setAttribute(k, String(v));
	};
	proto.show = function () {
		this.style.display = "";
	};
	proto.toggleVisibility = function (visible: boolean) {
		this.style.visibility = visible ? "" : "hidden";
	};
	(global as any).createEl = (tag: string, o?: any) =>
		create.call(null, tag, o);
	(global as any).createDiv = (o?: any) => create.call(null, "div", o);
}

describe("FilterDropdown in a pop-out window (#372)", () => {
	beforeAll(installDomHelpers);

	function openInPopout() {
		// An iframe stands in for the pop-out window
		const frame = document.createElement("iframe");
		document.body.appendChild(frame);
		const popoutDoc = frame.contentDocument!;
		const anchor = popoutDoc.createElement("button");
		popoutDoc.body.appendChild(anchor);

		const onClose = jest.fn();
		const dropdown = new FilterDropdown(
			{
				options: [{ id: "tag", label: "Tag", options: ["#a"] }],
				anchorElement: anchor,
				onSelect: jest.fn(),
				onClose,
			},
			{} as any,
		);
		dropdown.load();
		return { dropdown, popoutDoc, onClose };
	}

	it("attaches the dropdown to the view's document", () => {
		const { dropdown, popoutDoc } = openInPopout();

		// Compare as booleans: printing a Document on failure crashes jest
		expect(dropdown.element.ownerDocument === popoutDoc).toBe(true);
		expect(popoutDoc.body.contains(dropdown.element)).toBe(true);
		expect(document.body.contains(dropdown.element)).toBe(false);
	});

	it("closes on a click outside it in the view's window", () => {
		const { popoutDoc, onClose } = openInPopout();

		popoutDoc.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));

		expect(onClose).toHaveBeenCalled();
	});
});
