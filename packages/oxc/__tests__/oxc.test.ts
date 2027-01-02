/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import { SourceMap } from "node:module";
import type { Settings } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import { filesJS } from "../../../tests/files-path.ts";
import { runOneTest, tests } from "../../../tests/fixtures.ts";
import { minify } from "../../core/src/index.ts";
import { oxc } from "../src/index.ts";

const compressorLabel = "oxc";
const compressor = oxc;

describe("Package: oxc", async () => {
    if (!tests.commonjs) {
        throw new Error("Tests not found");
    }

    for (const options of tests.commonjs) {
        await runOneTest({ options, compressorLabel, compressor });
    }

    test("should compress javascript with oxc and create source map", async () => {
        const settings: Settings = {
            compressor: oxc,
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
        const content = '#!/usr/bin/env node\n\nconsole.log("café 😀");\n';
        const code = await minify({
            compressor: oxc,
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
                compressor: oxc,
                content: "/* only a comment */",
                options: { sourceMap: { url: "inline" } },
            })
        ).resolves.toBe("");
    });

    test("should throw an error for invalid js", async () => {
        const settings: Settings = {
            compressor: oxc,
            input: filesJS.errors,
            output: filesJS.fileJSOut,
        };

        await expect(minify(settings)).rejects.toThrow(
            "oxc minification failed"
        );
    });
});
