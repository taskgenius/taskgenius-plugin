/**
 * Safe evaluator for the `${= ... }` expressions in custom progress-bar text.
 *
 * Replaces `new Function(...)`: expressions are parsed and evaluated by a small
 * interpreter that only knows literals, the `data` object (own properties
 * only), `Math`, a fixed set of string / number methods, arithmetic,
 * comparison, logical and ternary operators. Anything else throws.
 *
 * Supported examples (from the progress-bar settings):
 *   "=".repeat(Math.floor(data.percentages.completed / 10))
 *   data.percentages.completed < 30 ? '🔴' : data.percentages.completed < 70 ? '🟠' : '🟢'
 */

type Value = unknown;

const MAX_EXPRESSION_LENGTH = 1000;
const MAX_STRING_LENGTH = 10000;

const MATH_MEMBERS: Record<string, unknown> = {
	floor: Math.floor,
	ceil: Math.ceil,
	round: Math.round,
	trunc: Math.trunc,
	abs: Math.abs,
	min: Math.min,
	max: Math.max,
	sign: Math.sign,
	pow: Math.pow,
	sqrt: Math.sqrt,
	PI: Math.PI,
	E: Math.E,
};

const STRING_METHODS = new Set([
	"repeat",
	"padStart",
	"padEnd",
	"slice",
	"substring",
	"toUpperCase",
	"toLowerCase",
	"trim",
	"charAt",
	"includes",
	"startsWith",
	"endsWith",
	"toString",
]);

const NUMBER_METHODS = new Set(["toFixed", "toPrecision", "toString"]);

/** Marker for the global `Math` namespace inside the interpreter */
const MATH_NAMESPACE = Object.freeze({ __safeMath: true });

type Token =
	| { type: "num"; value: number }
	| { type: "str"; value: string }
	| { type: "ident"; value: string }
	| { type: "op"; value: string };

const OPERATORS = [
	"===",
	"!==",
	"==",
	"!=",
	"<=",
	">=",
	"&&",
	"||",
	"<",
	">",
	"+",
	"-",
	"*",
	"/",
	"%",
	"!",
	"?",
	":",
	".",
	",",
	"(",
	")",
	"[",
	"]",
];

function tokenize(src: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	while (i < src.length) {
		const ch = src[i];
		if (/\s/.test(ch)) {
			i++;
			continue;
		}
		if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
			const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
			if (!m) throw new Error(`Invalid number at ${i}`);
			tokens.push({ type: "num", value: Number(m[0]) });
			i += m[0].length;
			continue;
		}
		if (ch === '"' || ch === "'") {
			let j = i + 1;
			let out = "";
			while (j < src.length && src[j] !== ch) {
				if (src[j] === "\\") {
					const next = src[j + 1];
					if (next === undefined) break;
					out += next === "n" ? "\n" : next === "t" ? "\t" : next;
					j += 2;
					continue;
				}
				out += src[j];
				j++;
			}
			if (src[j] !== ch) throw new Error("Unterminated string");
			tokens.push({ type: "str", value: out });
			i = j + 1;
			continue;
		}
		if (/[A-Za-z_$]/.test(ch)) {
			const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(src.slice(i));
			if (!m) throw new Error(`Invalid identifier at ${i}`);
			tokens.push({ type: "ident", value: m[0] });
			i += m[0].length;
			continue;
		}
		const op = OPERATORS.find((o) => src.startsWith(o, i));
		if (!op) throw new Error(`Unexpected character "${ch}"`);
		tokens.push({ type: "op", value: op });
		i += op.length;
	}
	return tokens;
}

class Parser {
	private pos = 0;

	constructor(
		private readonly tokens: Token[],
		private readonly data: Record<string, unknown>,
	) {}

	evaluate(): Value {
		const value = this.ternary();
		if (this.pos < this.tokens.length) {
			throw new Error("Unexpected token after expression");
		}
		return value;
	}

	private peek(): Token | undefined {
		return this.tokens[this.pos];
	}

	private isOp(value: string): boolean {
		const t = this.peek();
		return t?.type === "op" && t.value === value;
	}

	private expectOp(value: string): void {
		if (!this.isOp(value)) throw new Error(`Expected "${value}"`);
		this.pos++;
	}

	private ternary(): Value {
		const cond = this.logicalOr();
		if (!this.isOp("?")) return cond;
		this.pos++;
		const whenTrue = this.ternary();
		this.expectOp(":");
		const whenFalse = this.ternary();
		return cond ? whenTrue : whenFalse;
	}

	private logicalOr(): Value {
		let left = this.logicalAnd();
		while (this.isOp("||")) {
			this.pos++;
			const right = this.logicalAnd();
			left = left || right;
		}
		return left;
	}

	private logicalAnd(): Value {
		let left = this.equality();
		while (this.isOp("&&")) {
			this.pos++;
			const right = this.equality();
			left = left && right;
		}
		return left;
	}

	private equality(): Value {
		let left = this.relational();
		for (;;) {
			const t = this.peek();
			if (t?.type !== "op" || !["===", "!==", "==", "!="].includes(t.value)) {
				return left;
			}
			this.pos++;
			const right = this.relational();
			if (t.value === "===" || t.value === "==") left = left === right;
			else left = left !== right;
		}
	}

	private relational(): Value {
		let left = this.additive();
		for (;;) {
			const t = this.peek();
			if (t?.type !== "op" || !["<", "<=", ">", ">="].includes(t.value)) {
				return left;
			}
			this.pos++;
			const a = toNumberOrString(left);
			const b = toNumberOrString(this.additive());
			left =
				t.value === "<" ? a < b : t.value === "<=" ? a <= b : t.value === ">" ? a > b : a >= b;
		}
	}

	private additive(): Value {
		let left = this.multiplicative();
		for (;;) {
			const t = this.peek();
			if (t?.type !== "op" || (t.value !== "+" && t.value !== "-")) return left;
			this.pos++;
			const right = this.multiplicative();
			if (t.value === "+") {
				left =
					typeof left === "string" || typeof right === "string"
						? limitString(toText(left) + toText(right))
						: toNumber(left) + toNumber(right);
			} else {
				left = toNumber(left) - toNumber(right);
			}
		}
	}

	private multiplicative(): Value {
		let left = this.unary();
		for (;;) {
			const t = this.peek();
			if (t?.type !== "op" || !["*", "/", "%"].includes(t.value)) return left;
			this.pos++;
			const a = toNumber(left);
			const b = toNumber(this.unary());
			left = t.value === "*" ? a * b : t.value === "/" ? a / b : a % b;
		}
	}

	private unary(): Value {
		if (this.isOp("!")) {
			this.pos++;
			return !this.unary();
		}
		if (this.isOp("-")) {
			this.pos++;
			return -toNumber(this.unary());
		}
		if (this.isOp("+")) {
			this.pos++;
			return toNumber(this.unary());
		}
		return this.postfix();
	}

	private postfix(): Value {
		let value = this.primary();
		for (;;) {
			if (this.isOp(".")) {
				this.pos++;
				const t = this.peek();
				if (t?.type !== "ident") throw new Error("Expected property name");
				this.pos++;
				value = this.member(value, t.value);
			} else if (this.isOp("[")) {
				this.pos++;
				const key = this.ternary();
				this.expectOp("]");
				value = this.member(value, toText(key));
			} else if (this.isOp("(")) {
				this.pos++;
				const args: Value[] = [];
				if (!this.isOp(")")) {
					args.push(this.ternary());
					while (this.isOp(",")) {
						this.pos++;
						args.push(this.ternary());
					}
				}
				this.expectOp(")");
				value = call(value, args);
			} else {
				return value;
			}
		}
	}

	private primary(): Value {
		const t = this.peek();
		if (!t) throw new Error("Unexpected end of expression");
		this.pos++;
		switch (t.type) {
			case "num":
			case "str":
				return t.value;
			case "ident":
				switch (t.value) {
					case "data":
						return this.data;
					case "Math":
						return MATH_NAMESPACE;
					case "true":
						return true;
					case "false":
						return false;
					case "null":
						return null;
					case "undefined":
						return undefined;
					default:
						throw new Error(`Unknown identifier "${t.value}"`);
				}
			case "op":
				if (t.value === "(") {
					const value = this.ternary();
					this.expectOp(")");
					return value;
				}
				throw new Error(`Unexpected "${t.value}"`);
		}
	}

	private member(target: Value, name: string): Value {
		if (target === MATH_NAMESPACE) {
			if (!Object.prototype.hasOwnProperty.call(MATH_MEMBERS, name)) {
				throw new Error(`Math.${name} is not allowed`);
			}
			return MATH_MEMBERS[name];
		}
		if (typeof target === "string") {
			if (name === "length") return target.length;
			if (STRING_METHODS.has(name)) return new BoundMethod(target, name);
			throw new Error(`String method "${name}" is not allowed`);
		}
		if (typeof target === "number") {
			if (NUMBER_METHODS.has(name)) return new BoundMethod(target, name);
			throw new Error(`Number method "${name}" is not allowed`);
		}
		if (isPlainObject(target)) {
			// Only the data object's own values: no prototype members
			return Object.prototype.hasOwnProperty.call(target, name)
				? target[name]
				: undefined;
		}
		throw new Error(`Cannot read "${name}"`);
	}
}

class BoundMethod {
	constructor(
		readonly target: string | number,
		readonly name: string,
	) {}
}

function call(fn: Value, args: Value[]): Value {
	if (fn instanceof BoundMethod) {
		if (typeof fn.target === "string") {
			if (fn.name === "repeat") {
				const count = Math.max(0, Math.floor(toNumber(args[0])));
				if (count * fn.target.length > MAX_STRING_LENGTH) {
					throw new Error("repeat result too long");
				}
				return fn.target.repeat(count);
			}
			if (fn.name === "padStart" || fn.name === "padEnd") {
				const length = Math.min(Math.floor(toNumber(args[0])), MAX_STRING_LENGTH);
				const fill = args[1] === undefined ? " " : toText(args[1]);
				return fn.name === "padStart"
					? fn.target.padStart(length, fill)
					: fn.target.padEnd(length, fill);
			}
			const method = (String.prototype as unknown as Record<string, (...a: unknown[]) => unknown>)[fn.name];
			return method.apply(fn.target, args);
		}
		const method = (Number.prototype as unknown as Record<string, (...a: unknown[]) => unknown>)[fn.name];
		return method.apply(fn.target, args);
	}
	if (typeof fn === "function" && Object.values(MATH_MEMBERS).includes(fn)) {
		return (fn as (...a: number[]) => number)(...args.map(toNumber));
	}
	throw new Error("Not a callable function");
}

function isPlainObject(value: Value): value is Record<string, unknown> {
	if (value === null || typeof value !== "object") return false;
	const proto: unknown = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}

function toNumber(value: Value): number {
	if (typeof value === "number") return value;
	if (typeof value === "boolean") return value ? 1 : 0;
	if (typeof value === "string") return Number(value);
	if (value === null) return 0;
	return NaN;
}

function toNumberOrString(value: Value): number | string {
	return typeof value === "string" ? value : toNumber(value);
}

function toText(value: Value): string {
	if (value === undefined) return "undefined";
	if (value === null) return "null";
	if (typeof value === "string") return value;
	if (typeof value === "number" || typeof value === "boolean") return String(value);
	throw new Error("Cannot convert value to text");
}

function limitString(value: string): string {
	if (value.length > MAX_STRING_LENGTH) throw new Error("String too long");
	return value;
}

/**
 * Evaluate a progress-text expression against `data`.
 * Throws on syntax errors or anything outside the supported subset.
 */
export function evaluateSafeExpression(
	expression: string,
	data: Record<string, unknown>,
): Value {
	if (expression.length > MAX_EXPRESSION_LENGTH) {
		throw new Error("Expression too long");
	}
	return new Parser(tokenize(expression), data).evaluate();
}
