/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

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

    const newline = code.endsWith("\n") ? "" : "\n";
    const base64 = Buffer.from(map, "utf8").toString("base64");
    const url = `sourceMappingURL=data:application/json;charset=utf-8;base64,${base64}`;
    const comment = css ? `/*# ${url} */` : `//# ${url}`;
    return `${code}${newline}${comment}\n`;
}
