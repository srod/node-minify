/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import {
    mkdir,
    mkdtemp,
    readdir,
    readFile,
    rm,
    writeFile,
} from "node:fs/promises";
import { SourceMap } from "node:module";
import { pathToFileURL } from "node:url";
import type { Settings } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import { filesCSS, filesJS } from "../../../tests/files-path.ts";
import { runOneTest, tests } from "../../../tests/fixtures.ts";
import { minify } from "../../core/src/index.ts";
import { esbuild } from "../src/index.ts";

const compressorLabel = "esbuild";
const compressor = esbuild;

describe("Package: esbuild", async () => {
    test.each(["js", "css"] as const)(
        "should keep empty %s output empty with an inline source map",
        async (type) => {
            await expect(
                minify({
                    compressor: esbuild,
                    type,
                    content: "/* only a comment */",
                    options: { sourceMap: { url: "inline" } },
                })
            ).resolves.toBe("");
        }
    );

    describe("JavaScript", async () => {
        if (!tests.commonjs) {
            throw new Error("Tests not found");
        }

        for (const options of tests.commonjs) {
            const jsOptions = {
                ...options,
                minify: { ...options.minify, type: "js" as const },
            };
            await runOneTest({
                options: jsOptions,
                compressorLabel,
                compressor,
            });
        }

        test("should compress javascript with esbuild and create source map", async () => {
            const settings: Settings = {
                compressor: esbuild,
                input: filesJS.oneFile,
                output: filesJS.fileJSOut,
                type: "js",
                options: {
                    sourceMap: true,
                },
            };

            const min = await minify(settings);
            return expect(min).not.toBeNull();
        });

        test("should link to the map next to the sole output in an array", async () => {
            const dir = await mkdtemp("tests/tmp/esbuild-map-");
            try {
                const input = `${dir}/input.js`;
                const output = `${dir}/dist/out.js`;
                const url = `${dir}/dist/out #%.js.map`;
                const content = "console.log(42);\n";
                await mkdir(`${dir}/dist`);
                await writeFile(input, content);

                const code = await minify({
                    compressor: esbuild,
                    input: [input],
                    output: [output],
                    type: "js",
                    options: { sourceMap: { url } },
                });

                const written = await readFile(output, "utf8");
                expect(written).toBe(code);
                const link = written.match(
                    /\n\/\/# sourceMappingURL=(.+)\n$/
                )?.[1];
                expect(link).toBe("out%20%23%25.js.map");
                const linkedMap = await readFile(
                    new URL(link ?? "", pathToFileURL(output)),
                    "utf8"
                );
                expect(linkedMap).toBe(await readFile(url, "utf8"));
                expect(JSON.parse(linkedMap)).toMatchObject({
                    version: 3,
                    sourcesContent: [content],
                });
            } finally {
                await rm(dir, { recursive: true, force: true });
            }
        });

        test("should embed an inline source map", async () => {
            const content = '#!/usr/bin/env node\n\nconsole.log("café 😀");\n';
            const code = await minify({
                compressor: esbuild,
                type: "js",
                content,
                options: { sourceMap: { url: "inline" } },
            });

            expect(code).toMatch(/^#!\/usr\/bin\/env node\nconsole\.log\(/);
            const comment = /\n\/\/# sourceMappingURL=data:[^,]+,([\w+/=]+)\n$/;
            expect(code).toMatch(comment);
            const payload = code.match(comment)?.[1] ?? "";
            const map = new SourceMap(
                JSON.parse(Buffer.from(payload, "base64").toString("utf8"))
            );
            expect(map.payload).toMatchObject({
                version: 3,
                sourcesContent: [content],
            });
            expect(map.findEntry(1, 0)).toMatchObject({
                originalLine: 2,
                originalColumn: 0,
            });
        });

        test("should throw an error for invalid js", async () => {
            const settings: Settings = {
                compressor: esbuild,
                input: filesJS.errors,
                output: filesJS.fileJSOut,
                type: "js",
            };

            await expect(minify(settings)).rejects.toThrow("Transform failed");
        });

        const source =
            'function greet(firstName) { return "hello " + firstName; }';

        test("should honor minifyIdentifiers: false", async () => {
            const min = await minify({
                compressor: esbuild,
                content: source,
                type: "js",
                options: {
                    minifyIdentifiers: false,
                },
            });

            expect(min).toBe(
                'function greet(firstName){return"hello "+firstName}\n'
            );
        });

        test("should honor minifyWhitespace: false", async () => {
            const min = await minify({
                compressor: esbuild,
                content: source,
                type: "js",
                options: {
                    minifyWhitespace: false,
                },
            });

            expect(min).toBe(
                'function greet(e) {\n  return "hello " + e;\n}\n'
            );
        });

        test("should honor minifySyntax: false", async () => {
            const min = await minify({
                compressor: esbuild,
                content: "function find(isReady) { return isReady === true; }",
                type: "js",
                options: {
                    minifySyntax: false,
                },
            });

            expect(min).toBe("function find(n){return n===true}\n");
        });

        test("should honor minify: false", async () => {
            const min = await minify({
                compressor: esbuild,
                content: source,
                type: "js",
                options: {
                    minify: false,
                },
            });

            expect(min).toContain("firstName");
            expect(min.trim()).toContain("\n");
        });

        test("should mangle identifiers by default", async () => {
            const min = await minify({
                compressor: esbuild,
                content: source,
                type: "js",
            });

            expect(min).not.toContain("firstName");
        });
    });

    describe("CSS", async () => {
        if (!tests.commoncss) {
            throw new Error("Tests not found");
        }

        for (const options of tests.commoncss) {
            const cssOptions = {
                ...options,
                minify: { ...options.minify, type: "css" as const },
            };
            await runOneTest({
                options: cssOptions,
                compressorLabel,
                compressor,
            });
        }

        test("should omit source map comments when two files share one map", async () => {
            const dir = await mkdtemp("tests/tmp/esbuild-shared-map-");
            try {
                const a = `${dir}/a.css`;
                const b = `${dir}/b.css`;
                const output = [`${dir}/a.min.css`, `${dir}/b.min.css`];
                const url = `${dir}/x.map`;
                await Promise.all([
                    writeFile(a, "a { color: red; }"),
                    writeFile(b, "b { color: tan; }"),
                ]);

                await minify({
                    compressor: esbuild,
                    input: [a, b],
                    output,
                    type: "css",
                    options: { sourceMap: { url } },
                });

                const written = await Promise.all(
                    output.map((file) => readFile(file, "utf8"))
                );
                expect(written.join("\n")).not.toContain("sourceMappingURL");
                expect((await readdir(dir)).sort()).toEqual([
                    "a.css",
                    "a.min.css",
                    "b.css",
                    "b.min.css",
                    "x.map",
                ]);
            } finally {
                await rm(dir, { recursive: true, force: true });
            }
        });

        test("should link a source map in local-css output", async () => {
            const code = await minify({
                compressor: esbuild,
                type: "css",
                content: ".button { color: red; }",
                options: {
                    loader: "local-css",
                    sourceMap: { url: "out.css.map" },
                },
            });
            expect(code).toMatch(
                /\n\/\*# sourceMappingURL=out\.css\.map \*\/\n$/
            );
        });

        test("should embed an inline source map in CSS output", async () => {
            const content = '\n\na::after { content: "café 😀"; }\n';
            const code = await minify({
                compressor: esbuild,
                type: "css",
                content,
                options: { sourceMap: { url: "inline" } },
            });

            expect(code).toMatch(/^a:after\{/);
            const comment =
                /\/\*# sourceMappingURL=data:[^,]+,([\w+/=]+) \*\/\n$/;
            expect(code).toMatch(comment);
            const payload = code.match(comment)?.[1] ?? "";
            const map = new SourceMap(
                JSON.parse(Buffer.from(payload, "base64").toString("utf8"))
            );
            expect(map.payload).toMatchObject({
                version: 3,
                sourcesContent: [content],
            });
            expect(map.findEntry(0, 0)).toMatchObject({
                originalLine: 2,
                originalColumn: 0,
            });
        });

        test("should compress css with esbuild", async () => {
            const settings: Settings = {
                compressor: esbuild,
                input: filesCSS.fileCSS,
                output: filesCSS.fileCSSOut,
                type: "css",
            };

            const min = await minify(settings);
            return expect(min).not.toBeNull();
        });
    });

    test("should throw an error if type is not specified", async () => {
        const settings: Settings = {
            compressor: esbuild,
            input: filesJS.oneFile,
            output: filesJS.fileJSOut,
        };

        await expect(minify(settings)).rejects.toThrow(
            "You must specify a type: js or css"
        );
    });
});
