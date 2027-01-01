/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import { join, parse } from "node:path";
import type {
    CompressorOptions,
    CompressorResult,
    MinifierOptions,
    Settings,
} from "@node-minify/types";
import { ValidationError } from "./error.ts";
import { writeFileAsync } from "./writeFile.ts";

/**
 * Execute the configured compressor and persist its outputs according to the provided settings.
 *
 * @param settings - Compressor settings including output targets, options, and the `compressor` implementation
 * @param content - The input content to be compressed
 * @param index - Optional index used when processing multiple inputs
 * @returns The minified code produced by the compressor
 * @throws ValidationError If `settings` is missing, `settings.compressor` is not provided, or the compressor returns an invalid result
 */
export async function run<T extends CompressorOptions = CompressorOptions>({
    settings,
    content,
    index,
}: MinifierOptions<T>): Promise<string> {
    if (!settings) {
        throw new ValidationError("Settings must be provided");
    }

    if (!settings.compressor) {
        throw new ValidationError("Compressor must be provided in settings");
    }

    const result = await settings.compressor({
        settings,
        content,
        index,
    });

    validateCompressorResult(result, settings);

    await writeOutput(result, settings, index);

    return result.code;
}

/**
 * Verify that a compressor result is an object containing a string `code` property and narrow its type to `CompressorResult`.
 *
 * @param result - The value returned by the compressor to validate.
 * @param settings - Minifier settings (used to derive the compressor label for error messages).
 * @throws ValidationError - If `result` is not an object with a string `code` property.
 */
function validateCompressorResult<
    T extends CompressorOptions = CompressorOptions,
>(result: unknown, settings: Settings<T>): asserts result is CompressorResult {
    if (!result || typeof result !== "object") {
        const label = settings.compressorLabel || "compressor";
        throw new ValidationError(
            `Compressor '${label}' returned invalid result. Expected an object with { code: string }.`
        );
    }

    const obj = result as Record<string, unknown>;
    if (!("code" in obj) || typeof obj.code !== "string") {
        const label = settings.compressorLabel || "compressor";
        throw new ValidationError(
            `Compressor '${label}' must return { code: string }. Got: ${JSON.stringify(Object.keys(obj))}`
        );
    }
}

/**
 * Write compressor outputs to configured output paths unless execution is in-memory.
 *
 * Writes multiple outputs when `result.outputs` is present, writes `result.buffer` if provided, otherwise writes `result.code`. If `result.map` exists and a source map URL can be resolved from `settings`, the map file is written alongside the main output. The function returns without writing when `settings.output` is not set, when `settings.content` is provided (in-memory mode), or when `settings.allowEmptyOutput` is true and `result.code` is an empty string.
 *
 * @param result - Compressor result containing `code` and optional `buffer`, `map`, or `outputs`
 * @param settings - Settings that determine output destinations and in-memory mode
 * @param index - Optional batch/index marker forwarded to underlying write operations
 */
async function writeOutput<T extends CompressorOptions = CompressorOptions>(
    result: CompressorResult,
    settings: Settings<T>,
    index?: number
): Promise<void> {
    const isInMemoryMode = settings.content !== undefined;
    if (isInMemoryMode || !settings.output) {
        return;
    }

    const hasBuffer = result.buffer && result.buffer.length > 0;
    const hasOutputs = result.outputs && result.outputs.length > 0;
    const hasCode = result.code !== "";
    const isCompletelyEmpty = !hasCode && !hasBuffer && !hasOutputs;
    if (settings.allowEmptyOutput && isCompletelyEmpty) {
        return;
    }

    // Handle multi-output (for image conversion to multiple formats)
    if (result.outputs && result.outputs.length > 0) {
        await writeMultipleOutputs(result.outputs, settings, index);
        return;
    }

    // Handle single buffer output (for binary images)
    if (result.buffer) {
        await writeFileAsync({
            file: settings.output,
            content: result.buffer,
            index,
        });
        return;
    }

    // Default: write code (string) output
    const writePromises = [
        writeFileAsync({
            file: settings.output,
            content: result.code,
            index,
        }),
    ];

    if (result.map) {
        const sourceMapUrl = getSourceMapUrl(settings);
        if (sourceMapUrl) {
            writePromises.push(
                writeFileAsync({
                    file: sourceMapUrl,
                    content: result.map,
                    index,
                })
            );
        }
    }

    await Promise.all(writePromises);
}

/**
 * Extract an input file path from the input configuration.
 *
 * @param input - A single file path, an array of paths, or undefined
 * @param index - Optional index of the current input being processed when `input` is an array
 * @returns The indexed input file path when available, otherwise the first input file path or an empty string
 */
function getInputFile(
    input: string | string[] | undefined,
    index?: number
): string {
    if (typeof input === "string") {
        return input;
    }
    if (Array.isArray(input) && input.length > 0) {
        if (index !== undefined) {
            return input[index] ?? "";
        }
        return input[0] ?? "";
    }
    return "";
}

/**
 * Write compressor outputs to files resolved from the provided settings.
 *
 * Resolves a target path for each output entry based on settings.output and settings.input, then writes each entry's content to its resolved file location.
 *
 * @param outputs - Array of compressor output entries (each entry typically contains `content` and optional `format`) to be written.
 * @param settings - Settings used to resolve target paths (may supply `output` pattern/array and `input` for deriving names).
 * @param index - Optional numeric index forwarded to the file writer for each write operation.
 */
async function writeMultipleOutputs<
    T extends CompressorOptions = CompressorOptions,
>(
    outputs: NonNullable<CompressorResult["outputs"]>,
    settings: Settings<T>,
    index?: number
): Promise<void> {
    const output = settings.output;
    const perFormatOutputs = Array.isArray(output) && index === undefined;
    const inputFile = getInputFile(settings.input, index);
    const inputDir = parse(inputFile).dir;
    const inputBase = parse(inputFile).name;
    const baseName = inputBase || "output";
    const currentOutput =
        Array.isArray(output) && index !== undefined ? output[index] : output;
    const withFormatExtension = (file: string, format: string): string =>
        file.endsWith(`.${format}`) ? file : `${file}.${format}`;

    const promises = outputs.map(async (outputResult, i) => {
        if (!outputResult) {
            return;
        }

        // Write outputs in parallel to improve performance
        const format = outputResult.format || "out";
        let targetFile: string;

        const arrayItem = perFormatOutputs ? output[i] : undefined;

        if (
            perFormatOutputs &&
            arrayItem !== undefined &&
            arrayItem !== "$1" &&
            arrayItem.trim() !== ""
        ) {
            if (arrayItem.includes("$1")) {
                const outputFile = arrayItem.replace(/\$1/g, baseName);
                targetFile = parse(outputFile).ext
                    ? outputFile
                    : withFormatExtension(outputFile, format);
            } else {
                targetFile = parse(arrayItem).ext
                    ? arrayItem
                    : withFormatExtension(arrayItem, format);
            }
        } else if (
            typeof currentOutput === "string" &&
            currentOutput === "$1"
        ) {
            // $1 only: auto-generate from input filename in input directory
            targetFile = inputDir
                ? join(inputDir, `${baseName}.${format}`)
                : `${baseName}.${format}`;
        } else if (
            typeof currentOutput === "string" &&
            currentOutput.includes("$1")
        ) {
            // $1 pattern in path: replace and append format
            const outputFile = currentOutput.replace(/\$1/g, baseName);
            targetFile = withFormatExtension(outputFile, format);
        } else if (
            typeof currentOutput === "string" &&
            currentOutput.trim() !== ""
        ) {
            // Single string output: append format extension
            targetFile = withFormatExtension(currentOutput, format);
        } else {
            // Fallback
            targetFile = inputDir
                ? join(inputDir, `${baseName}.${format}`)
                : `${baseName}.${format}`;
        }

        await writeFileAsync({
            file: targetFile,
            content: outputResult.content,
            index,
        });
    });

    await Promise.all(promises);
}

/**
 * Resolve the configured source map path or URL from the provided settings.
 *
 * @param settings - Minifier settings that may include `options.sourceMap` or `options._sourceMap`
 * @returns The source map URL or filename when configured, `undefined` otherwise.
 */
function getSourceMapUrl<T extends CompressorOptions = CompressorOptions>(
    settings: Settings<T>
): string | undefined {
    const options = settings.options as Record<string, unknown> | undefined;
    if (!options) {
        return undefined;
    }

    const sourceMap = options.sourceMap as Record<string, unknown> | undefined;
    if (sourceMap) {
        if (typeof sourceMap.url === "string") {
            // Terser still returns a map when it embeds it in the code.
            return sourceMap.url === "inline" ? undefined : sourceMap.url;
        }
        if (typeof sourceMap.filename === "string") {
            return sourceMap.filename;
        }
    }

    const _sourceMap = options._sourceMap as
        | Record<string, unknown>
        | undefined;
    if (_sourceMap && typeof _sourceMap.url === "string") {
        return _sourceMap.url;
    }

    return undefined;
}
