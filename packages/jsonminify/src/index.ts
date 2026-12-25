/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import type { CompressorResult, MinifierOptions } from "@node-minify/types";
import { ensureStringContent } from "@node-minify/utils";
import { stripJson } from "./strip.ts";

/**
 * Minifies JSON input by removing comments and whitespace.
 *
 * @param content - Input JSON to minify (string or Buffer)
 * @returns An object with `code` containing the minified JSON string
 */
export async function jsonMinify({
    content,
}: MinifierOptions): Promise<CompressorResult> {
    const contentStr = ensureStringContent(content, "jsonminify");

    return { code: stripJson(contentStr) };
}
