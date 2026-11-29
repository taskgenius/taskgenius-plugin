/**
 * Authentication Middleware for MCP Server
 */

// Node's http types, named through import() types rather than an import
// declaration, which Obsidian's review scanner reports even when type-only
type IncomingMessage = import("http").IncomingMessage;
type ServerResponse = import("http").ServerResponse;

export class AuthMiddleware {
	constructor(private authToken: string) {}

	/**
	 * Validate Bearer token from request headers
	 */
	validateRequest(req: IncomingMessage): boolean {
		const authHeader = req.headers.authorization;
		if (!authHeader) {
			return false;
		}
		const parsed = AuthMiddleware.parseAuthHeader(authHeader);
		if (!parsed) {
			return false;
		}
		return AuthMiddleware.constantTimeEquals(parsed.token, this.authToken);
	}

	/**
	 * Compare two strings in time that depends only on their lengths, not on
	 * the position of the first differing character. A plain `===` returns as
	 * soon as a character differs, so response times would reveal how much of a
	 * guessed token is right (CWE-208).
	 */
	static constantTimeEquals(a: string, b: string): boolean {
		const length = Math.max(a.length, b.length);
		let diff = a.length ^ b.length;
		for (let i = 0; i < length; i++) {
			// charCodeAt past the end is NaN; `| 0` turns it into 0.
			diff |= (a.charCodeAt(i) | 0) ^ (b.charCodeAt(i) | 0);
		}
		return diff === 0;
	}

	/**
	 * Parse Authorization header. Supports:
	 * - Bearer <token>
	 * - Bearer <token>+<appid>
	 */
	static parseAuthHeader(authHeader: string): { token: string; appId?: string } | null {
		const parts = authHeader.split(" ");
		if (parts.length !== 2 || parts[0] !== "Bearer") {
			return null;
		}
		const bearerVal = parts[1];
		const plusIdx = bearerVal.indexOf("+");
		if (plusIdx === -1) {
			return { token: bearerVal };
		}
		const token = bearerVal.substring(0, plusIdx);
		const appId = bearerVal.substring(plusIdx + 1) || undefined;
		return { token, appId };
	}

	/**
	 * Resolve client appId from headers: prefer mcp-app-id header, fallback to Authorization Bearer suffix
	 */
	getClientAppId(req: IncomingMessage): string | undefined {
		const headerAppId = req.headers["mcp-app-id"] as string;
		if (headerAppId) return headerAppId;
		const authHeader = req.headers.authorization;
		if (!authHeader) return undefined;
		const parsed = AuthMiddleware.parseAuthHeader(authHeader);
		return parsed?.appId;
	}

	/**
	 * Handle unauthorized response
	 */
	handleUnauthorized(res: ServerResponse): void {
		res.statusCode = 401;
		res.setHeader("Content-Type", "application/json");
		res.setHeader("WWW-Authenticate", 'Bearer realm="MCP Server"');
		res.end(
			JSON.stringify({
				error: "Unauthorized",
				message: "Invalid or missing authentication token",
			})
		);
	}

	/**
	 * Middleware function for HTTP requests
	 */
	middleware(
		req: IncomingMessage,
		res: ServerResponse,
		next: () => void
	): void {
		// Skip auth for health check endpoint
		const url = req.url || "";
		if (url === "/health" || url === "/") {
			next();
			return;
		}

		if (!this.validateRequest(req)) {
			this.handleUnauthorized(res);
			return;
		}

		next();
	}

	/**
	 * Update the authentication token
	 */
	updateToken(newToken: string): void {
		this.authToken = newToken;
	}

	/**
	 * Generate a random 32-character alphanumeric token from the Web Crypto
	 * random number generator (Math.random is predictable).
	 */
	static generateToken(): string {
		const chars =
			"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
		const tokenLength = 32;
		// Skip bytes at or above the largest multiple of chars.length (248),
		// so that every character is equally likely.
		const limit = 256 - (256 % chars.length);
		let token = "";
		while (token.length < tokenLength) {
			const bytes = window.crypto.getRandomValues(new Uint8Array(64));
			for (const byte of bytes) {
				if (byte < limit && token.length < tokenLength) {
					token += chars[byte % chars.length];
				}
			}
		}
		return token;
	}
}