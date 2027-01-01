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
import { minify as swcMinify } from "@swc/core";

/**
 * Minifies JavaScript/TypeScript source using SWC with compression and mangling enabled.
 *
 * @param settings - Optional minifier settings; `settings.options` are merged into SWC options and may include `sourceMap`. Unless `module` is set, the input is read as a script, then as a module if that fails.
 * @param content - The input source to minify. Non-string inputs will be coerced to a string.
 * @returns An object with `code` containing the minified source and `map` containing the source map if produced, otherwise `undefined`.
 * @throws Error `swc minification failed: <message>` with the original error as `cause` if SWC fails.
 */
export async function swc({
    settings,
    content,
}: MinifierOptions): Promise<CompressorResult> {
    const contentStr = ensureStringContent(content, "swc");

    const { sourceMap, restOptions } = extractSourceMapOption(
        settings?.options
    );

    try {
        const options = {
            compress: true,
            mangle: true,
            sourceMap,
            ...restOptions,
        };
        // Not `module: "unknown"`: it drops code from scripts that use import.source() or import.defer()
        const result = await swcMinify(contentStr, options).catch((error) => {
            if (restOptions.module !== undefined) {
                throw error;
            }
            return swcMinify(contentStr, { ...options, module: true });
        });

        const map = result.map || undefined;
        const code =
            map && isInlineSourceMap(settings?.options?.sourceMap)
                ? appendInlineSourceMap(result.code, map)
                : result.code;
        return { code, map };
    } catch (error) {
        throw wrapMinificationError("swc", error);
    }
}
