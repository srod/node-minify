/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { minify } from "@node-minify/core";
import { swc } from "@node-minify/swc";
import { terser } from "@node-minify/terser";
import type { Compressor, Settings } from "@node-minify/types";

type LevelOptions = { level: number };
const custom: Compressor<LevelOptions> = async ({ settings }) => ({
    code: String(settings.options?.level),
});

// Compiled by the root typecheck against the packages' emitted declarations.
export async function checkMinifyOptions() {
    const content = "const foo = 1;";
    await minify({ compressor: terser, content, options: { mangle: true } });
    await minify({ compressor: swc, content, options: { mangle: true } });
    await minify({ compressor: custom, content, options: { level: 1 } });
    await minify<LevelOptions>({
        compressor: custom,
        content,
        options: { level: 1 },
    });
    await minify({
        compressor: async ({ settings }) => ({
            code: (settings.options?.level ?? 0).toFixed(),
        }),
        content,
        options: { level: 1 },
    });
    const settings: Settings = {
        compressor: terser,
        content,
        options: { mangle: true },
    };
    await minify(settings);
    // @ts-expect-error testing invalid input: custom compressor requires a numeric level
    await minify({ compressor: custom, content, options: { level: "high" } });
}
