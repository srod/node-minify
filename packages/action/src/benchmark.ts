/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { benchmark } from "@node-minify/benchmark";
import { getContentFromFilesAsync } from "@node-minify/utils";
import { TYPE_REQUIRED_COMPRESSORS } from "./inputs.ts";
import { resolveInput } from "./minify.ts";
import type { ActionInputs, BenchmarkResult } from "./types.ts";

/**
 * Benchmarks one file, or several files joined into one as `minify` does.
 *
 * @param inputPath - Path of the file, or paths of the files to join
 * @param options - Benchmark options other than the input
 * @returns The benchmark package's result, with a single entry in `files`
 */
async function benchmarkInput(
    inputPath: string | string[],
    options: Omit<Parameters<typeof benchmark>[0], "input">
): ReturnType<typeof benchmark> {
    if (!Array.isArray(inputPath)) {
        return benchmark({ ...options, input: inputPath });
    }

    const tempDir = await mkdtemp(join(tmpdir(), "node-minify-action-"));
    try {
        const bundle = join(tempDir, `bundle${extname(inputPath[0] ?? "")}`);
        await writeFile(bundle, await getContentFromFilesAsync(inputPath));
        return await benchmark({ ...options, input: bundle });
    } finally {
        await rm(tempDir, { recursive: true, force: true });
    }
}

/**
 * Run benchmark comparison across multiple compressors.
 *
 * Uses the @node-minify/benchmark package to run each compressor and
 * converts the results to the action's BenchmarkResult format.
 *
 * @param inputs - Action inputs containing input file, benchmark compressors, and options
 * @returns BenchmarkResult with per-compressor metrics and recommendations
 */
export async function runBenchmark(
    inputs: ActionInputs
): Promise<BenchmarkResult> {
    const { input } = inputs;
    if (!input) {
        throw new Error("Input file is required for benchmark mode");
    }

    // Filter out compressors that require 'type' when type is not provided
    const compressors = inputs.type
        ? inputs.benchmarkCompressors
        : inputs.benchmarkCompressors.filter(
              (c) => !TYPE_REQUIRED_COMPRESSORS.some((r) => r === c)
          );

    const result = await benchmarkInput(resolveInput(inputs), {
        compressors,
        includeGzip: inputs.includeGzip,
        type: inputs.type,
        iterations: 1,
    });

    // Convert benchmark package result to action's BenchmarkResult type
    const fileResult = result.files[0];
    if (!fileResult) {
        throw new Error(
            `Benchmark failed: no results for input "${inputs.input}". ` +
                "Check that the file exists and at least one compressor succeeded."
        );
    }

    return {
        file: input,
        originalSize: fileResult.originalSizeBytes,
        compressors: fileResult.results.map((r) => ({
            compressor: r.compressor,
            success: r.success,
            size: r.sizeBytes,
            reduction: r.reductionPercent,
            gzipSize: r.gzipBytes,
            timeMs: r.timeMs,
            error: r.error,
        })),
        recommended:
            result.summary.recommended !== "N/A"
                ? result.summary.recommended
                : undefined,
        bestCompression:
            result.summary.bestCompression !== "N/A"
                ? result.summary.bestCompression
                : undefined,
        bestSpeed:
            result.summary.bestPerformance !== "N/A"
                ? result.summary.bestPerformance
                : undefined,
    };
}
