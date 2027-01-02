/*!
 * node-minify
 * Copyright (c) 2011-2027 Rodolphe Stoclin
 * MIT Licensed
 */

import type { CompressorResult, MinifierOptions } from "@node-minify/types";
import {
    appendSourceMap,
    ensureStringContent,
    extractSourceMapOption,
    wrapMinificationError,
} from "@node-minify/utils";
import type { TransformOptions } from "esbuild";
import { transform } from "esbuild";

/**
 * Minifies JavaScript or CSS content using esbuild according to the provided settings.
 *
 * @param settings - Minification settings; `settings.type` must be `"js"` or `"css"`. Optional `settings.options` are passed to esbuild.transform (except `sourceMap` which is handled separately).
 * @param content - Input content to be minified; will be converted to a string if necessary.
 * @param index - The output index when writing multiple files.
 * @returns An object with `code` containing the minified output and `map` containing the source map if produced, otherwise `undefined`.
 * @throws Error if `settings.type` is missing or not `"js"` or `"css"`.
 * @throws Error `esbuild minification failed: <message>` with the original error as `cause` if esbuild fails.
 */
export async function esbuild({
    settings,
    content,
    index,
}: MinifierOptions): Promise<CompressorResult> {
    const contentStr = ensureStringContent(content, "esbuild");

    if (
        !settings?.type ||
        (settings.type !== "js" && settings.type !== "css")
    ) {
        throw new Error("You must specify a type: js or css");
    }

    const loader = settings.type === "css" ? "css" : "js";
    const { sourceMap, restOptions } = extractSourceMapOption(
        settings?.options
    );
    // esbuild does all three when `minify` is true, even if one of them is false.
    const {
        minify = true,
        minifyWhitespace = minify,
        minifyIdentifiers = minify,
        minifySyntax = minify,
        ...esbuildOptions
    } = restOptions as TransformOptions;

    try {
        const options = {
            loader,
            minifyWhitespace,
            minifyIdentifiers,
            minifySyntax,
            sourcemap: sourceMap,
            ...esbuildOptions,
        } satisfies TransformOptions;
        const result = await transform(contentStr, options);

        const map = result.map || undefined;
        const code =
            map && !("sourcemap" in esbuildOptions)
                ? appendSourceMap(
                      result.code,
                      map,
                      settings,
                      index,
                      options.loader === "css" || options.loader === "local-css"
                  )
                : result.code;
        return { code, map };
    } catch (error) {
        throw wrapMinificationError("esbuild", error);
    }
}
