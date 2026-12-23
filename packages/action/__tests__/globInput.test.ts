/*! node-minify action tests - MIT Licensed */

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { runBenchmark } from "../src/benchmark.ts";
import { runMinification } from "../src/minify.ts";
import type { ActionInputs } from "../src/types.ts";

const FIRST = "var first = 1;\n";
const SECOND = "var second = 2;\n";

describe("explicit mode with a glob input", () => {
    let workingDirectory: string;
    let inputs: ActionInputs;

    beforeEach(async () => {
        workingDirectory = path.join(
            await mkdtemp(path.join(tmpdir(), "nm-glob-")),
            "app (1)"
        );
        await mkdir(path.join(workingDirectory, "src/nested"), {
            recursive: true,
        });
        await writeFile(path.join(workingDirectory, "src/first.js"), FIRST);
        await writeFile(
            path.join(workingDirectory, "src/nested/second.js"),
            SECOND
        );
        inputs = {
            input: "src/**/*.js",
            output: "bundle.js",
            compressor: "terser",
            options: {},
            reportSummary: false,
            reportPRComment: false,
            reportAnnotations: false,
            benchmark: false,
            benchmarkCompressors: ["terser"],
            failOnIncrease: false,
            minReduction: 0,
            includeGzip: false,
            workingDirectory,
            auto: false,
            outputDir: "dist",
            dryRun: false,
        };
    });

    afterEach(async () => {
        await rm(path.dirname(workingDirectory), {
            recursive: true,
            force: true,
        });
    });

    test("joins every matching file into the output", async () => {
        const result = await runMinification(inputs);

        const bundle = await readFile(
            path.join(workingDirectory, "bundle.js"),
            "utf8"
        );
        expect(bundle).toContain("first=1");
        expect(bundle).toContain("second=2");
        expect(result.files).toHaveLength(1);
        expect(result.files[0]?.file).toBe("src/**/*.js");
        expect(result.totalOriginalSize).toBe(`${FIRST}\n${SECOND}`.length);
        expect(result.totalMinifiedSize).toBe(bundle.length);
    });

    test("joins the files in the order of their paths", async () => {
        await writeFile(
            path.join(workingDirectory, "src/zlast.js"),
            "var last = 3;"
        );

        await runMinification(inputs);

        const bundle = await readFile(
            path.join(workingDirectory, "bundle.js"),
            "utf8"
        );
        expect(bundle).toMatch(/first=1.*second=2.*last=3/);
    });

    test("does not include a previous output that matches the pattern", async () => {
        const output = "src/bundle.js";
        await writeFile(
            path.join(workingDirectory, output),
            "var previousRun = 0;"
        );

        await runMinification({ ...inputs, output });

        const bundle = await readFile(
            path.join(workingDirectory, output),
            "utf8"
        );
        expect(bundle).toContain("first=1");
        expect(bundle).not.toContain("previousRun");
    });

    test("fails when no file matches", async () => {
        await expect(
            runMinification({ ...inputs, input: "src/**/*.css" })
        ).rejects.toThrow("No files matched input pattern: src/**/*.css");
    });

    test("benchmarks a pattern that matches one image", async () => {
        const png = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "base64"
        );
        await writeFile(path.join(workingDirectory, "src/pixel.png"), png);

        const result = await runBenchmark({
            ...inputs,
            input: "src/*.png",
            output: "pixel.webp",
            benchmarkCompressors: ["sharp"],
        });

        expect(result.originalSize).toBe(png.length);
        expect(result.compressors[0]?.error).toBeUndefined();
    });

    test("benchmarks the same content", async () => {
        const output = "src/bundle.js";
        const { totalMinifiedSize, totalOriginalSize } = await runMinification({
            ...inputs,
            output,
        });

        const result = await runBenchmark({ ...inputs, output });

        expect(result.file).toBe("src/**/*.js");
        expect(result.originalSize).toBe(totalOriginalSize);
        expect(result.compressors).toHaveLength(1);
        expect(result.compressors[0]?.size).toBe(totalMinifiedSize);
    });
});
