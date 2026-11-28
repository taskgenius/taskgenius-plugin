jest.mock("../components/features/habit/habitcard/habitcard", () => ({
	HabitCard: class {},
}));
jest.mock("../components/features/habit/habit", () => ({
	EventDetailModal: class {},
}));

import { renderPieDot } from "../components/features/habit/habitcard/scheduledhabitcard";

const SVG_NS = "http://www.w3.org/2000/svg";

describe("renderPieDot", () => {
	it("builds the progress SVG as DOM nodes instead of an HTML string", () => {
		const parent = document.createElement("div");
		renderPieDot(parent, 2, 4);

		const svg = parent.querySelector("svg");
		expect(svg?.namespaceURI).toBe(SVG_NS);
		expect(svg?.getAttribute("viewBox")).toBe("0 0 20 20");
		const circles = parent.querySelectorAll("circle");
		expect(circles).toHaveLength(2);
		const circumference = 2 * Math.PI * 8;
		expect(Number(circles[1].getAttribute("stroke-dashoffset"))).toBeCloseTo(
			circumference / 2,
		);
		expect(parent.querySelector("text")?.textContent).toBe("2");
	});

	it("omits the count when nothing is completed and renders nothing without events", () => {
		const parent = document.createElement("div");
		renderPieDot(parent, 0, 3);
		expect(parent.querySelector("text")).toBeNull();

		const empty = document.createElement("div");
		renderPieDot(empty, 1, 0);
		expect(empty.childElementCount).toBe(0);
	});
});
