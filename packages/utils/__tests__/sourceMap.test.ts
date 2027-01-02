/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import type { Settings } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import {
    appendInlineSourceMap,
    appendSourceMap,
    extractSourceMapOption,
    getSourceMapBoolean,
    isInlineSourceMap,
} from "../src/sourceMap.ts";

describe("getSourceMapBoolean", () => {
    test("returns false for undefined options", () => {
        expect(getSourceMapBoolean(undefined)).toBe(false);
    });

    test("returns false for empty options object", () => {
        expect(getSourceMapBoolean({})).toBe(false);
    });

    test("returns false when sourceMap is false", () => {
        expect(getSourceMapBoolean({ sourceMap: false })).toBe(false);
    });

    test("returns false when sourceMap is null", () => {
        expect(getSourceMapBoolean({ sourceMap: null })).toBe(false);
    });

    test("returns false when sourceMap is undefined", () => {
        expect(getSourceMapBoolean({ sourceMap: undefined })).toBe(false);
    });

    test("returns true when sourceMap is true", () => {
        expect(getSourceMapBoolean({ sourceMap: true })).toBe(true);
    });

    test("returns true when sourceMap is 1", () => {
        expect(getSourceMapBoolean({ sourceMap: 1 })).toBe(true);
    });

    test("returns true when sourceMap is a non-empty string", () => {
        expect(getSourceMapBoolean({ sourceMap: "true" })).toBe(true);
    });

    test("returns true when sourceMap is an object", () => {
        expect(getSourceMapBoolean({ sourceMap: {} })).toBe(true);
    });

    test("ignores other options", () => {
        expect(
            getSourceMapBoolean({
                sourceMap: true,
                compress: true,
                mangle: false,
            })
        ).toBe(true);
    });
});

describe("extractSourceMapOption", () => {
    test("returns false and empty object for undefined options", () => {
        const result = extractSourceMapOption(undefined);
        expect(result.sourceMap).toBe(false);
        expect(result.restOptions).toEqual({});
    });

    test("returns false and empty object for empty options", () => {
        const result = extractSourceMapOption({});
        expect(result.sourceMap).toBe(false);
        expect(result.restOptions).toEqual({});
    });

    test("returns false and empty object when sourceMap is false", () => {
        const result = extractSourceMapOption({ sourceMap: false });
        expect(result.sourceMap).toBe(false);
        expect(result.restOptions).toEqual({});
    });

    test("returns true and empty object when sourceMap is true", () => {
        const result = extractSourceMapOption({ sourceMap: true });
        expect(result.sourceMap).toBe(true);
        expect(result.restOptions).toEqual({});
    });

    test("returns true and preserves other options", () => {
        const result = extractSourceMapOption({
            sourceMap: true,
            compress: true,
            mangle: false,
        });
        expect(result.sourceMap).toBe(true);
        expect(result.restOptions).toEqual({
            compress: true,
            mangle: false,
        });
    });

    test("returns false and preserves other options when sourceMap is false", () => {
        const result = extractSourceMapOption({
            sourceMap: false,
            compress: true,
            mangle: false,
        });
        expect(result.sourceMap).toBe(false);
        expect(result.restOptions).toEqual({
            compress: true,
            mangle: false,
        });
    });

    test("returns true when sourceMap is truthy value", () => {
        const result = extractSourceMapOption({ sourceMap: 1 });
        expect(result.sourceMap).toBe(true);
        expect(result.restOptions).toEqual({});
    });

    test("does not mutate original options object", () => {
        const original = { sourceMap: true, compress: true };
        const result = extractSourceMapOption(original);
        expect(original).toEqual({ sourceMap: true, compress: true });
        expect(result.restOptions).toEqual({ compress: true });
    });
});

describe("isInlineSourceMap", () => {
    test("returns true only for an inline url", () => {
        expect(isInlineSourceMap({ url: "inline" })).toBe(true);
        for (const sourceMap of [
            undefined,
            null,
            true,
            "inline",
            { filename: "inline" },
            { url: "out.js.map" },
        ]) {
            expect(isInlineSourceMap(sourceMap)).toBe(false);
        }
    });
});

describe("appendInlineSourceMap", () => {
    const map = '{"version":3}';
    const url =
        "sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozfQ==";

    test("appends a line comment to JavaScript", () => {
        expect(appendInlineSourceMap("a();", map)).toBe(`a();\n//# ${url}\n`);
        expect(appendInlineSourceMap("a();\n", map)).toBe(`a();\n//# ${url}\n`);
    });

    test("appends a block comment to CSS", () => {
        expect(appendInlineSourceMap("a{b:c}", map, true)).toBe(
            `a{b:c}\n/*# ${url} */\n`
        );
    });

    test("keeps blank output", () => {
        expect(appendInlineSourceMap("", map)).toBe("");
        expect(appendInlineSourceMap("\n", map)).toBe("\n");
    });
});

describe("appendSourceMap", () => {
    const map = '{"version":3}';
    const compressor: Settings["compressor"] = async () => ({ code: "a();" });

    test.each([
        ["out.js", "out.js.map", "out.js.map"],
        ["dist/out.js", "dist/out.js.map", "out.js.map"],
        ["dist/out.js", "maps/out.js.map", "../maps/out.js.map"],
        ["dist/out.js", "dist/maps:out.js.map", "maps%3Aout.js.map"],
    ])("links from %s to %s as %s", (output, url, link) => {
        const settings = {
            compressor,
            output,
            options: { sourceMap: { url } },
        };
        expect(appendSourceMap("a();\n", map, settings)).toBe(
            `a();\n//# sourceMappingURL=${link}\n`
        );
    });

    test("uses the indexed path for a single output in an array", () => {
        const settings = {
            compressor,
            input: ["src.js"],
            output: ["second/dist/out.js"],
            options: { sourceMap: { url: "second/maps/out.js.map" } },
        };
        expect(appendSourceMap("a();", map, settings, 0)).toBe(
            "a();\n//# sourceMappingURL=../maps/out.js.map\n"
        );
    });

    test("omits the comment for every output sharing one external map", () => {
        const settings = {
            compressor,
            input: ["a.js", "b.js"],
            output: ["first/out.js", "second/dist/out.js"],
            options: { sourceMap: { url: "maps/out.js.map" } },
        };
        expect(appendSourceMap("a();", map, settings, 0)).toBe("a();");
        expect(appendSourceMap("b();", map, settings, 1)).toBe("b();");
    });

    test("links one map when multiple inputs are concatenated", () => {
        const settings = {
            compressor,
            input: ["a.js", "b.js"],
            output: "dist/out.js",
            options: { sourceMap: { url: "dist/out.js.map" } },
        };
        expect(appendSourceMap("a();b();", map, settings)).toBe(
            "a();b();\n//# sourceMappingURL=out.js.map\n"
        );
    });

    test("preserves the supplied URL in memory with multiple output paths", () => {
        const settings = {
            compressor,
            content: "a();",
            output: ["first/out.js", "second/out.js"],
            options: { sourceMap: { url: "maps/out.js.map" } },
        };
        expect(appendSourceMap("a();", map, settings, 0)).toBe(
            "a();\n//# sourceMappingURL=maps/out.js.map\n"
        );
    });

    test.each([
        [
            "in memory",
            { content: "", output: "dist/out.js" },
            "dist/out.js.map",
        ],
        ["without an output path", {}, "dist/out.js.map"],
        [
            "with a URL scheme in memory",
            { content: "" },
            "https://example.com/out.js.map?v=1#map",
        ],
    ])("preserves the supplied URL %s", (_label, paths, url) => {
        const settings = {
            compressor,
            ...paths,
            options: { sourceMap: { url } },
        };
        expect(appendSourceMap("a();", map, settings)).toBe(
            `a();\n//# sourceMappingURL=${url}\n`
        );
    });

    test("escapes characters that would end the comment in a supplied URL", () => {
        const settings = {
            compressor,
            content: "",
            options: {
                sourceMap: { url: "maps*/a b\n\u2028'c\".css.map?v=%20" },
            },
        };
        expect(appendSourceMap("a{b:c}", map, settings, undefined, true)).toBe(
            "a{b:c}\n/*# sourceMappingURL=maps%2A/a%20b%0A%E2%80%A8%27c%22.css.map?v=%20 */\n"
        );
    });

    test.skipIf(process.platform === "win32")(
        "escapes a backslash in a file name",
        () => {
            const settings = {
                compressor,
                output: "dist/out.js",
                options: { sourceMap: { url: "dist/map\\out.js.map" } },
            };
            expect(appendSourceMap("a();", map, settings)).toBe(
                "a();\n//# sourceMappingURL=map%5Cout.js.map\n"
            );
        }
    );

    test("escapes a file path in a CSS comment", () => {
        const settings = {
            compressor,
            output: "dist/out.css",
            options: { sourceMap: { url: "dist/map */a #%'é.css.map" } },
        };
        expect(appendSourceMap("a{b:c}", map, settings, undefined, true)).toBe(
            "a{b:c}\n/*# sourceMappingURL=map%20%2A/a%20%23%25%27é.css.map */\n"
        );
    });

    test("embeds an inline map even when there are multiple outputs", () => {
        const settings = {
            compressor,
            input: ["a.js", "b.js"],
            output: ["dist/a.js", "dist/b.js"],
            options: { sourceMap: { url: "inline" } },
        };
        expect(appendSourceMap("a();", map, settings, 0)).toBe(
            appendInlineSourceMap("a();", map)
        );
    });

    test("keeps blank output", () => {
        const settings = {
            compressor,
            output: "dist/out.js",
            options: { sourceMap: { url: "dist/out.js.map" } },
        };
        expect(appendSourceMap(" \n", map, settings)).toBe(" \n");
    });

    test.each([
        true,
        { filename: "out.js.map" },
        { url: "" },
        { url: 1 },
        "out.js.map",
        null,
        undefined,
    ])("keeps code with sourceMap %j", (sourceMap) => {
        const settings = { compressor, options: { sourceMap } };
        expect(appendSourceMap("a();", map, settings)).toBe("a();");
    });
});
