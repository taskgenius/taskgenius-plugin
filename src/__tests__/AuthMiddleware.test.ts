/**
 * #575: the MCP server must compare bearer tokens in constant time.
 */
import type { IncomingMessage } from "http";
import { AuthMiddleware } from "@/mcp/auth/AuthMiddleware";

function request(authorization?: string): IncomingMessage {
	return { headers: { authorization } } as unknown as IncomingMessage;
}

describe("AuthMiddleware.constantTimeEquals", () => {
	it("accepts equal strings", () => {
		expect(AuthMiddleware.constantTimeEquals("abc123", "abc123")).toBe(true);
		expect(AuthMiddleware.constantTimeEquals("", "")).toBe(true);
	});

	it("rejects strings that differ anywhere", () => {
		expect(AuthMiddleware.constantTimeEquals("xbc123", "abc123")).toBe(false);
		expect(AuthMiddleware.constantTimeEquals("abc12x", "abc123")).toBe(false);
	});

	it("rejects prefixes and extensions of the token", () => {
		expect(AuthMiddleware.constantTimeEquals("abc", "abc123")).toBe(false);
		expect(AuthMiddleware.constantTimeEquals("abc1234", "abc123")).toBe(false);
		expect(AuthMiddleware.constantTimeEquals("", "abc123")).toBe(false);
	});

	it("does not treat a missing character as a NUL character", () => {
		expect(AuthMiddleware.constantTimeEquals("abc\0", "abc")).toBe(false);
	});
});

describe("AuthMiddleware.validateRequest", () => {
	const auth = new AuthMiddleware("secret-token");

	it("accepts the right bearer token, with or without an app id", () => {
		expect(auth.validateRequest(request("Bearer secret-token"))).toBe(true);
		expect(auth.validateRequest(request("Bearer secret-token+my-app"))).toBe(
			true,
		);
	});

	it("rejects wrong, partial or missing tokens", () => {
		expect(auth.validateRequest(request("Bearer secret-tokem"))).toBe(false);
		expect(auth.validateRequest(request("Bearer secret"))).toBe(false);
		expect(auth.validateRequest(request("Bearer "))).toBe(false);
		expect(auth.validateRequest(request("Basic secret-token"))).toBe(false);
		expect(auth.validateRequest(request())).toBe(false);
	});

	it("checks against the updated token", () => {
		const updated = new AuthMiddleware("old-token");
		updated.updateToken("new-token");
		expect(updated.validateRequest(request("Bearer new-token"))).toBe(true);
		expect(updated.validateRequest(request("Bearer old-token"))).toBe(false);
	});
});
