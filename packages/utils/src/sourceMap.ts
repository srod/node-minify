/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import { dirname, relative, sep } from "node:path";
import type { Settings } from "@node-minify/types";

/**
 * Normalize sourceMap option to boolean for compressors that only accept boolean.
 *
 * @deprecated Removed in v12. Use `extractSourceMapOption` instead.
 * @param options - Compressor options object that may contain a `sourceMap` property
 * @returns `true` if `sourceMap` is truthy, `false` otherwise
 */
export function getSourceMapBoolean(
    options?: Record<string, unknown>
): boolean {
    return !!options?.sourceMap;
}

/**
 * Extract sourceMap from options, returning the boolean flag and remaining options separately.
 * Useful for compressors where sourceMap must be handled as a distinct parameter.
 *
 * @param options - Compressor options object that may contain a `sourceMap` property
 * @returns Object with `sourceMap` boolean and `restOptions` without the sourceMap key
 */
export function extractSourceMapOption(options?: Record<string, unknown>): {
    sourceMap: boolean;
    restOptions: Record<string, unknown>;
} {
    if (!options) {
        return { sourceMap: false, restOptions: {} };
    }
    const { sourceMap, ...restOptions } = options;
    return {
        sourceMap: !!sourceMap,
        restOptions,
    };
}

/**
 * Check whether the source map should be embedded in the minified output.
 *
 * @param sourceMap - The original `options.sourceMap` value.
 * @returns Whether the source map URL is set to `"inline"`.
 */
export function isInlineSourceMap(sourceMap: unknown): boolean {
    return (
        typeof sourceMap === "object" &&
        sourceMap !== null &&
        "url" in sourceMap &&
        sourceMap.url === "inline"
    );
}

/**
 * Append an inline source map comment to nonblank output.
 *
 * @param code - The minified output described by the map.
 * @param map - The source map as a JSON string.
 * @param css - Whether to use a CSS block comment.
 * @returns The output with a source map data URL, or the original blank output.
 */
export function appendInlineSourceMap(
    code: string,
    map: string,
    css = false
): string {
    if (code.trim() === "") {
        return code;
    }

    const base64 = Buffer.from(map, "utf8").toString("base64");
    return appendSourceMapComment(
        code,
        `data:application/json;charset=utf-8;base64,${base64}`,
        css
    );
}

/**
 * Append an inline or linked source map comment, skipping links to a shared map file.
 *
 * @param code - The minified output described by the map.
 * @param map - The source map as a JSON string.
 * @param settings - Settings containing the source map URL and output paths.
 * @param index - The output index when writing multiple files.
 * @param css - Whether to use a CSS block comment.
 * @returns The output with a source map comment, or the original code when no comment is needed.
 */
export function appendSourceMap(
    code: string,
    map: string,
    settings: Settings,
    index?: number,
    css = false
): string {
    const sourceMap = settings?.options?.sourceMap;
    if (
        typeof sourceMap !== "object" ||
        sourceMap === null ||
        !("url" in sourceMap) ||
        typeof sourceMap.url !== "string" ||
        sourceMap.url === "" ||
        code.trim() === ""
    ) {
        return code;
    }

    const { url } = sourceMap;
    if (url === "inline") {
        return appendInlineSourceMap(code, map, css);
    }

    const { output, content } = settings;
    const outputFile =
        Array.isArray(output) && index !== undefined ? output[index] : output;
    if (
        content !== undefined ||
        typeof outputFile !== "string" ||
        !outputFile
    ) {
        return appendSourceMapComment(code, url, css);
    }

    // All outputs write their map to the same file, so only one map survives.
    if (Array.isArray(output) && output.length > 1) {
        return code;
    }

    const link = relative(dirname(outputFile), url).replaceAll(sep, "/");
    return appendSourceMapComment(code, escapeUrl(link, /[%#?:\\]/g), css);
}

function escapeUrl(url: string, characters: RegExp): string {
    return url.replace(characters, (char) =>
        Buffer.from(char).toString("hex").toUpperCase().replace(/../g, "%$&")
    );
}

function appendSourceMapComment(
    code: string,
    url: string,
    css: boolean
): string {
    const newline = code.endsWith("\n") ? "" : "\n";
    // These would end the URL, the line or a CSS comment.
    const directive = `sourceMappingURL=${escapeUrl(url, /[\s"'*]/g)}`;
    const comment = css ? `/*# ${directive} */` : `//# ${directive}`;
    return `${code}${newline}${comment}\n`;
}
