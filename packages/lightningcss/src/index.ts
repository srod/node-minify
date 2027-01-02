/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import type { CompressorResult, MinifierOptions } from "@node-minify/types";
import {
    appendInlineSourceMap,
    ensureStringContent,
    extractSourceMapOption,
    isInlineSourceMap,
    wrapMinificationError,
} from "@node-minify/utils";
import { transform } from "lightningcss";

/**
 * Minifies CSS using the lightningcss transform and returns the minified output.
 *
 * @param settings - Minifier settings; `settings.options`, if present, are forwarded to lightningcss transform as transform options.
 * @param content - Input CSS content to be minified; non-string inputs will be converted to a string.
 * @returns An object with `code` containing the minified CSS and `map` containing the source map as a string when available, otherwise `undefined`.
 * @throws Error `lightningcss minification failed: <message>` with the original error as `cause` if lightningcss fails.
 */
export async function lightningCss({
    settings,
    content,
}: MinifierOptions): Promise<CompressorResult> {
    const contentStr = ensureStringContent(content, "lightningcss");

    const { sourceMap, restOptions } = extractSourceMapOption(
        settings?.options
    );

    try {
        const result = transform({
            filename: "input.css",
            code: Buffer.from(contentStr),
            minify: true,
            sourceMap,
            ...restOptions,
        });

        const map = result.map?.toString();
        const code = result.code.toString();
        return {
            code:
                map && isInlineSourceMap(settings?.options?.sourceMap)
                    ? appendInlineSourceMap(code, map, true)
                    : code,
            map,
        };
    } catch (error) {
        throw wrapMinificationError("lightningcss", error);
    }
}
