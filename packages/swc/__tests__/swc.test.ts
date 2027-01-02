/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import { SourceMap } from "node:module";
import { runInNewContext } from "node:vm";
import type { Settings } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import { filesJS } from "../../../tests/files-path.ts";
import { runOneTest, tests } from "../../../tests/fixtures.ts";
import { minify } from "../../core/src/index.ts";
import { swc } from "../src/index.ts";

const compressorLabel = "swc";
const compressor = swc;

describe("Package: swc", async () => {
    if (!tests.commonjs) {
        throw new Error("Tests not found");
    }

    for (const options of tests.commonjs) {
        await runOneTest({ options, compressorLabel, compressor });
    }

    test("should compress javascript with swc and create source map", async () => {
        const settings: Settings = {
            compressor: swc,
            input: filesJS.oneFile,
            output: filesJS.fileJSOut,
            options: {
                sourceMap: true,
            },
        };

        const min = await minify(settings);
        return expect(min).not.toBeNull();
    });

    test("should link to the source map relative to the output", async () => {
        const { code, map } = await compressor({
            settings: {
                compressor,
                output: "dist/out.js",
                options: { sourceMap: { url: "maps/out.js.map" } },
            },
            content: "console.log(42);",
        });

        expect(code).toMatch(
            /\n\/\/# sourceMappingURL=\.\.\/maps\/out\.js\.map\n$/
        );
        expect(map).toEqual(expect.any(String));
    });

    test("should embed an inline source map", async () => {
        const content =
            '#!/usr/bin/env node\n\nconsole.log("café 😀");\nexport const ready = true;\n';
        const code = await minify({
            compressor: swc,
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

    test("should keep empty output empty with an inline source map", async () => {
        await expect(
            minify({
                compressor: swc,
                content: "/* only a comment */",
                options: { sourceMap: { url: "inline" } },
            })
        ).resolves.toBe("");
    });

    test("should throw an error for invalid js", async () => {
        const settings: Settings = {
            compressor: swc,
            input: filesJS.errors,
            output: filesJS.fileJSOut,
        };

        await expect(minify(settings)).rejects.toThrow();
    });

    test("should compress a module by default", async () => {
        const code = await minify({
            compressor: swc,
            content: `
                import path from "node:path";
                const longLocalName = await Promise.resolve("/dir/app.js");
                export const name = path.basename(longLocalName);
            `,
        });

        expect(code).not.toContain("longLocalName");
        const module = await import(
            /* @vite-ignore */ `data:text/javascript,${encodeURIComponent(code)}`
        );
        expect(module.name).toBe("app.js");
    });

    test("should compress a module without import or export by default", async () => {
        const code = await minify({
            compressor: swc,
            content: "globalThis.swcTest = await Promise.resolve( 1 );",
        });

        expect(code).toContain("await Promise.resolve(1)");
    });

    test("should keep the global names of a script", async () => {
        const code = await minify({
            compressor: swc,
            content:
                "var publicApi = 1; function helper(longName) { return longName + publicApi; }",
        });

        expect(code).not.toContain("longName");
        expect(runInNewContext(`${code};publicApi + helper(2)`)).toBe(4);
    });

    test("should compress a script that is not valid as a module", async () => {
        const code = await minify({
            compressor: swc,
            content: "with (Math) { max(1, 2); }",
        });

        expect(runInNewContext(code)).toBe(2);
    });

    test("should keep the global names of a script that uses import.source", async () => {
        const code = await minify({
            compressor: swc,
            content:
                "var publicApi = 1; function load() { return import.source('./a.wasm'); }",
        });

        expect(code).toContain("publicApi");
        expect(code).toContain("function load");
    });

    test("should keep a call to a script function named await", async () => {
        const code = await minify({
            compressor: swc,
            content: "function await(x) { result = x; }\nawait\n(2);",
        });

        expect(runInNewContext(`${code};result`)).toBe(2);
    });

    test("should let options.module override the detection", async () => {
        const settings: Settings = {
            compressor: swc,
            content: "export const a = 1;",
            options: { module: false },
        };

        await expect(minify(settings)).rejects.toThrow(
            "swc minification failed"
        );
    });
});
