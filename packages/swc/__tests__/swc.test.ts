/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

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

    describe("module detection", () => {
        const script = "var alpha = 1; function add(n) { return n + alpha; }";
        const esm =
            "import { beta } from './beta.js'; const alpha = beta; export function add(n) { return n + alpha; }";

        test("should compress a file with import and export by default", async () => {
            const min = await minify({ compressor: swc, content: esm });

            expect(min).toMatch(/^import\{beta as \w+\}from"\.\/beta\.js";/);
            expect(min).toMatch(/export function add\(/);
        });

        test("should compress a script the same as with module set to false", async () => {
            const min = await minify({ compressor: swc, content: script });

            const settings: Settings = {
                compressor: swc,
                content: script,
                options: { module: false },
            };
            expect(min).toBe(await minify(settings));
            expect(min).toContain("alpha");
        });

        test("should let options.module override the default", async () => {
            const asScript: Settings = {
                compressor: swc,
                content: esm,
                options: { module: false },
            };
            await expect(minify(asScript)).rejects.toThrow(
                "cannot be used outside of module code"
            );

            const asModule: Settings = {
                compressor: swc,
                content: script,
                options: { module: true },
            };
            expect(await minify(asModule)).not.toContain("alpha");
        });
    });

    test("should throw an error for invalid js", async () => {
        const settings: Settings = {
            compressor: swc,
            input: filesJS.errors,
            output: filesJS.fileJSOut,
        };

        await expect(minify(settings)).rejects.toThrow();
    });
});
