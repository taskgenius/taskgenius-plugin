import {
	addStatusMapping,
	parseStatusMappingInput,
	removeStatusMapping,
} from "@/components/features/settings/components/FileSourceSettingsSection";
import type { StatusMappingConfig } from "@/types/file-source";

const createMapping = (): StatusMappingConfig => ({
	enabled: true,
	metadataToSymbol: { completed: "x", done: "x" },
	symbolToMetadata: { x: "completed" },
	autoDetect: false,
	caseSensitive: false,
});

describe("FileSource status mapping settings (#440)", () => {
	describe("parseStatusMappingInput", () => {
		it("parses metadata value and symbol", () => {
			expect(parseStatusMappingInput("blocked:b")).toEqual({
				metadata: "blocked",
				symbol: "b",
			});
		});

		it("trims the metadata value and a padded symbol, but keeps a space symbol", () => {
			expect(parseStatusMappingInput("  on hold : h ")).toEqual({
				metadata: "on hold",
				symbol: "h",
			});
			expect(parseStatusMappingInput("new: ")).toEqual({
				metadata: "new",
				symbol: " ",
			});
		});

		it("rejects input without a metadata value or a single-character symbol", () => {
			expect(parseStatusMappingInput("blocked")).toBeNull();
			expect(parseStatusMappingInput("blocked:")).toBeNull();
			expect(parseStatusMappingInput(":b")).toBeNull();
			expect(parseStatusMappingInput("blocked:bb")).toBeNull();
		});
	});

	it("adds a mapping and its reverse mapping when the symbol has none", () => {
		const mapping = createMapping();

		addStatusMapping(mapping, "blocked", "b");
		addStatusMapping(mapping, "finished", "x");

		expect(mapping.metadataToSymbol).toEqual({
			completed: "x",
			done: "x",
			blocked: "b",
			finished: "x",
		});
		expect(mapping.symbolToMetadata).toEqual({
			x: "completed",
			b: "blocked",
		});
	});

	it("removes a mapping and the reverse mapping that points to it", () => {
		const mapping = createMapping();
		addStatusMapping(mapping, "blocked", "b");

		removeStatusMapping(mapping, "blocked");
		removeStatusMapping(mapping, "done");

		expect(mapping.metadataToSymbol).toEqual({ completed: "x" });
		// "x" still maps back to "completed", which was not removed
		expect(mapping.symbolToMetadata).toEqual({ x: "completed" });
	});

	it("moves the reverse mapping to another value with the same symbol", () => {
		const mapping = createMapping();

		removeStatusMapping(mapping, "completed");

		expect(mapping.metadataToSymbol).toEqual({ done: "x" });
		expect(mapping.symbolToMetadata).toEqual({ x: "done" });
	});
});
