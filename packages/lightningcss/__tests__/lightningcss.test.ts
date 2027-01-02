/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import { SourceMap } from "node:module";
import type { Settings } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import { filesCSS } from "../../../tests/files-path.ts";
import { runOneTest, tests } from "../../../tests/fixtures.ts";
import { minify } from "../../core/src/index.ts";
import { lightningCss } from "../src/index.ts";

const compressorLabel = "lightningcss";
const compressor = lightningCss;

describe("Package: lightningcss", async () => {
    if (!tests.commoncss) {
        throw new Error("Tests not found");
    }

    for (const options of tests.commoncss) {
        await runOneTest({ options, compressorLabel, compressor });
    }

    test("should compress css with lightningcss", async () => {
        const settings: Settings = {
            compressor: lightningCss,
            input: filesCSS.fileCSS,
            output: filesCSS.fileCSSOut,
        };

        const min = await minify(settings);
        return expect(min).not.toBeNull();
    });

    test("should compress css with lightningcss and create source map", async () => {
        const settings: Settings = {
            compressor: lightningCss,
            input: filesCSS.fileCSS,
            output: filesCSS.fileCSSOut,
            options: {
                sourceMap: true,
            },
        };

        const min = await minify(settings);
        return expect(min).not.toBeNull();
    });

    const inlineSourceMap = { url: "inline" };
    const inlineComment =
        /\n\/\*# sourceMappingURL=data:application\/json;charset=utf-8;base64,([\w+/=]+) \*\/\n$/;

    test("should embed the generated source map in a CSS comment", async () => {
        const content = '\n\na::after { content: "café 😀"; }\n';
        const { code, map } = await lightningCss({
            settings: { compressor, options: { sourceMap: inlineSourceMap } },
            content,
        });

        expect(code).toMatch(/^a:after\{/);
        expect(code).toMatch(inlineComment);
        const payload = code.match(inlineComment)?.[1] ?? "";
        const decoded = Buffer.from(payload, "base64").toString("utf8");
        expect(decoded).toBe(map);
        const sourceMap = new SourceMap(JSON.parse(decoded));
        expect(sourceMap.payload).toMatchObject({
            version: 3,
            sources: ["input.css"],
            sourcesContent: [content],
        });
        expect(sourceMap.findEntry(0, 0)).toMatchObject({
            originalLine: 2,
            originalColumn: 0,
        });
    });

    test("should keep empty output empty with an inline source map", async () => {
        await expect(
            minify({
                compressor,
                content: "/* only a comment */",
                options: { sourceMap: inlineSourceMap },
            })
        ).resolves.toBe("");
    });

    test.each([true, { filename: "output.css.map" }, undefined, false])(
        "should keep output unchanged without a source map URL (%j)",
        async (sourceMap) => {
            const result = await lightningCss({
                settings: { compressor, options: { sourceMap } },
                content: "a { color: red; }",
            });

            expect(result.code).toBe("a{color:red}");
            if (sourceMap) {
                expect(result.map).toEqual(expect.any(String));
            } else {
                expect(result.map).toBeUndefined();
            }
        }
    );

    test("should link to the source map in a CSS comment", async () => {
        const { code, map } = await lightningCss({
            settings: {
                compressor,
                output: "dist/out.css",
                options: { sourceMap: { url: "dist/out.css.map" } },
            },
            content: "a { color: red; }",
        });

        expect(code).toBe(
            "a{color:red}\n/*# sourceMappingURL=out.css.map */\n"
        );
        expect(map).toEqual(expect.any(String));
    });

    test.each(["file comment", "inline comment"] as const)(
        "should embed the composed source map with an input %s",
        async (inputMapType) => {
            const inputMap = JSON.stringify({
                version: 3,
                sources: ["original.scss"],
                sourcesContent: ["a { color: red; }"],
                names: [],
                mappings: "AAAA",
            });
            const url =
                inputMapType === "inline comment"
                    ? `data:application/json;base64,${Buffer.from(inputMap).toString("base64")}`
                    : "old.css.map";
            const { code } = await lightningCss({
                settings: {
                    compressor,
                    options: {
                        sourceMap: inlineSourceMap,
                        ...(inputMapType === "file comment" && {
                            inputSourceMap: inputMap,
                        }),
                    },
                },
                content: `a { color: red; }\n/*# sourceMappingURL=${url} */`,
            });

            expect(code.replace(inlineComment, "")).toBe("a{color:red}");
            const payload = code.match(inlineComment)?.[1] ?? "";
            const sourceMap = new SourceMap(
                JSON.parse(Buffer.from(payload, "base64").toString("utf8"))
            );
            expect(sourceMap.findEntry(0, 0)).toMatchObject({
                originalSource: "original.scss",
                originalLine: 0,
                originalColumn: 0,
            });
        }
    );

    test("should throw an error for invalid css", async () => {
        const settings: Settings = {
            compressor: lightningCss,
            input: filesCSS.fileCSSErrors,
            output: filesCSS.fileCSSOut,
        };

        const error = await minify(settings).catch((e: unknown) => e);

        expect((error as Error).message).toMatch(
            /^lightningcss minification failed: /
        );
        expect((error as Error).cause).toBeInstanceOf(SyntaxError);
    });

    test("should throw an error for array content", async () => {
        await expect(
            lightningCss({
                settings: {} as Settings,
                content: [Buffer.from("a"), Buffer.from("b")],
            })
        ).rejects.toThrow(
            "lightningcss compressor does not support array content"
        );
    });
});
