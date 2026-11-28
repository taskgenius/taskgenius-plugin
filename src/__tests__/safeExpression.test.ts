import { evaluateSafeExpression } from "../utils/safe-expression";

const data = {
	completed: 4,
	total: 10,
	inProgress: 1,
	percentages: { completed: 40, inProgress: 10, abandoned: 0, planned: 0, notStarted: 50 },
};

describe("evaluateSafeExpression", () => {
	it("evaluates the progress-bar examples from the settings", () => {
		expect(
			evaluateSafeExpression(
				'"=".repeat(Math.floor(data.percentages.completed/10)) + " ".repeat(10-Math.floor(data.percentages.completed/10))',
				data,
			),
		).toBe("====      ");
		expect(
			evaluateSafeExpression(
				'"⬛".repeat(Math.floor(data.percentages.completed/10)) + "⬜".repeat(10-Math.floor(data.percentages.completed/10))',
				data,
			),
		).toBe("⬛⬛⬛⬛⬜⬜⬜⬜⬜⬜");
		expect(
			evaluateSafeExpression(
				"data.percentages.completed < 30 ? '🔴' : data.percentages.completed < 70 ? '🟠' : '🟢'",
				data,
			),
		).toBe("🟠");
	});

	it("supports arithmetic, logic and number/string methods", () => {
		expect(evaluateSafeExpression("(data.completed / data.total * 100).toFixed(1) + '%'", data)).toBe("40.0%");
		expect(evaluateSafeExpression("Math.max(data.completed, 7) - -1", data)).toBe(8);
		expect(evaluateSafeExpression("data.inProgress > 0 && !(data.total === 0)", data)).toBe(true);
		expect(evaluateSafeExpression("'ab'.toUpperCase().padStart(4, '.')", data)).toBe("..AB");
		expect(evaluateSafeExpression("data.missing", data)).toBeUndefined();
	});

	const blocked = [
		"globalThis",
		"window.alert(1)",
		"this",
		"require('fs')",
		"data.constructor",
		"data['__proto__']",
		"data.percentages.constructor.constructor('return 1')()",
		"''.constructor",
		"Math.constructor",
		"(1).constructor",
		"data.completed = 1",
		"`template`",
		"'x'.repeat(1e9)",
		"Function('return 1')()",
	];
	for (const expr of blocked) {
		it(`rejects or neutralises ${expr}`, () => {
			let result: unknown;
			try {
				result = evaluateSafeExpression(expr, data);
			} catch {
				return; // rejected
			}
			// Only harmless values may come back (e.g. prototype keys read as undefined)
			expect(result).toBeUndefined();
		});
	}
});
