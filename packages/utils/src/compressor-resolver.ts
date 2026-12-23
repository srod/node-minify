/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Compressor } from "@node-minify/types";
import {
    COMPRESSOR_REGISTRY,
    getCompressorEntry,
} from "./compressor-registry.ts";

/**
 * Known compressor exports for built-in @node-minify packages, derived from the registry.
 * Maps compressor name to the exported function name.
 */
const KNOWN_COMPRESSOR_EXPORTS: Record<string, string> = {};

/**
 * Friendly aliases mapping a user-facing compressor name to its canonical
 * built-in package name (e.g. `gcc` → `google-closure-compiler`), derived from the registry.
 */
const COMPRESSOR_ALIASES: Record<string, string> = {};

for (const entry of COMPRESSOR_REGISTRY) {
    if (!("exportName" in entry)) continue;
    KNOWN_COMPRESSOR_EXPORTS[entry.name] = entry.exportName;
    if ("aliases" in entry) {
        for (const alias of entry.aliases) {
            COMPRESSOR_ALIASES[alias] = entry.name;
        }
    }
}

/**
 * Resolve a compressor alias to its canonical name.
 *
 * @param name - The compressor name or alias
 * @returns The canonical compressor name, or `name` unchanged if it is not an alias
 */
function resolveAlias(name: string): string {
    return COMPRESSOR_ALIASES[name] ?? name;
}

/**
 * Result from resolving a compressor.
 */
export type CompressorResolution = {
    /**
     * The resolved compressor function.
     */
    compressor: Compressor;

    /**
     * Label for the compressor (used in logs/reports).
     */
    label: string;

    /**
     * Whether this is a built-in @node-minify compressor.
     */
    isBuiltIn: boolean;
};

/**
 * Determines whether a string represents a local file path.
 *
 * @deprecated Removed in v12, with no replacement. `resolveCompressor` already accepts local paths.
 * @param name - The path string to test
 * @returns `true` if `name` appears to be a local file path, `false` otherwise
 */
export function isLocalPath(name: string): boolean {
    return (
        name.startsWith("./") ||
        name.startsWith("../") ||
        name.startsWith("/") ||
        /^[a-zA-Z]:[/\\]/.test(name)
    );
}

/**
 * Converts a package name to camelCase for export lookup.
 *
 * @param name - The package or file name to convert
 * @returns The input `name` converted to camelCase
 */
function toCamelCase(name: string): string {
    return name.replace(/[-_](.)/g, (_, char) => char.toUpperCase());
}

/**
 * Resolve a compressor function exported by a loaded module.
 *
 * @param mod - The imported module object to inspect for exports
 * @param name - The package or file name used to derive known and camelCase export names
 * @returns The resolved `Compressor` function if found, or `null` if no suitable function export exists
 */
function extractCompressor(
    mod: Record<string, unknown>,
    name: string
): Compressor | null {
    const knownExport = KNOWN_COMPRESSOR_EXPORTS[name];
    if (knownExport && typeof mod[knownExport] === "function") {
        return mod[knownExport] as Compressor;
    }

    const baseName = name.includes("/")
        ? (name.split("/").pop() ?? name)
        : name;
    const camelName = toCamelCase(baseName);
    if (typeof mod[camelName] === "function") {
        return mod[camelName] as Compressor;
    }

    if (typeof mod.compressor === "function") {
        return mod.compressor as Compressor;
    }

    if (typeof mod.default === "function") {
        return mod.default as Compressor;
    }

    for (const value of Object.values(mod)) {
        if (typeof value === "function") {
            return value as Compressor;
        }
    }

    return null;
}

/**
 * Create a display label from a compressor package name or a local file path.
 *
 * @param name - Compressor npm package name or a local file path
 * @returns The package name for npm compressors, or the local file's basename without extension
 */
function generateLabel(name: string): string {
    if (isLocalPath(name)) {
        return path.basename(name).replace(/\.(js|ts|mjs|cjs)$/, "");
    }
    return name;
}

/**
 * Import a package by name, first as seen from this module, then as seen from the working directory.
 * The GitHub Action and a globally installed CLI run outside the project that has the compressors installed.
 *
 * @param name - The npm package name
 * @returns The imported module
 * @throws Error if the package cannot be loaded from either place
 */
async function importPackage(name: string): Promise<Record<string, unknown>> {
    try {
        return await import(name);
    } catch {
        const projectRequire = createRequire(
            path.join(process.cwd(), "package.json")
        );
        return await import(pathToFileURL(projectRequire.resolve(name)).href);
    }
}

/**
 * Try to resolve a compressor from a built-in @node-minify package.
 *
 * @deprecated Removed in v12. Use `resolveCompressor` instead.
 * @param name - The compressor name (e.g., "terser", "esbuild")
 * @returns The resolved CompressorResolution if found, or `null` if not installed/available
 */
export async function tryResolveBuiltIn(
    name: string
): Promise<CompressorResolution | null> {
    const canonical = resolveAlias(name);
    if (!(canonical in KNOWN_COMPRESSOR_EXPORTS)) {
        return null;
    }

    try {
        const mod = await importPackage(`@node-minify/${canonical}`);
        const compressor = extractCompressor(mod, canonical);

        if (compressor) {
            return {
                compressor,
                label: canonical,
                isBuiltIn: true,
            };
        }
    } catch {
        // Built-in package not installed
    }

    return null;
}

/**
 * Try to resolve a compressor from an npm package.
 *
 * @deprecated Removed in v12. Use `resolveCompressor` instead.
 * @param name - The npm package name
 * @returns The resolved CompressorResolution if found, or `null` if not resolvable
 * @throws Error if the package is found but doesn't export a valid compressor
 */
export async function tryResolveNpmPackage(
    name: string
): Promise<CompressorResolution | null> {
    try {
        const mod = await importPackage(name);
        const compressor = extractCompressor(mod, name);

        if (compressor) {
            return {
                compressor,
                label: generateLabel(name),
                isBuiltIn: false,
            };
        }

        throw new Error(
            `Package '${name}' doesn't export a valid compressor function. ` +
                `Expected a function as default export, named export 'compressor', or ` +
                `named export '${toCamelCase(name)}'.`
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("doesn't export a valid compressor")
        ) {
            throw error;
        }
        return null;
    }
}

/**
 * Try to resolve a compressor from a local file path.
 *
 * @deprecated Removed in v12. Use `resolveCompressor` instead.
 * @param name - The local file path (e.g., "./my-compressor.js")
 * @returns The resolved CompressorResolution if found, or `null` if not a local path
 * @throws Error if the file is found but doesn't export a valid compressor
 */
export async function tryResolveLocalFile(
    name: string
): Promise<CompressorResolution | null> {
    if (!isLocalPath(name)) {
        return null;
    }

    try {
        const absolutePath = path.resolve(process.cwd(), name);
        const fileUrl = pathToFileURL(absolutePath).href;
        const mod = (await import(fileUrl)) as Record<string, unknown>;
        const compressor = extractCompressor(mod, name);

        if (compressor) {
            return {
                compressor,
                label: generateLabel(name),
                isBuiltIn: false,
            };
        }

        throw new Error(
            `Local file '${name}' doesn't export a valid compressor function. ` +
                `Expected a function as default export or named export 'compressor'.`
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("doesn't export a valid compressor")
        ) {
            throw error;
        }
        throw new Error(
            `Could not load local compressor '${name}'. ` +
                `File not found or failed to import: ${error instanceof Error ? error.message : String(error)}`
        );
    }
}

/**
 * Resolve a compressor by name from a built-in @node-minify package, an installed npm package, or a local file path.
 *
 * @param name - Compressor identifier: a built-in name (e.g., "terser"), an npm package name, or a local path (e.g., "./compressor.js")
 * @returns The resolved CompressorResolution containing the compressor function, a display `label`, and `isBuiltIn` flag
 * @throws Error if the compressor was removed in v11 (matched by name or package name), naming its replacement
 * @throws Error if the compressor cannot be found or the module does not export a valid compressor function
 */
export async function resolveCompressor(
    name: string
): Promise<CompressorResolution> {
    const entry = getCompressorEntry(name);
    if (entry?.status === "removed") {
        throw new Error(
            `Compressor '${name}' was removed in v11. ` +
                `Use '${entry.replacement ?? "a supported compressor"}' instead.`
        );
    }

    // 1. Try built-in @node-minify package
    const builtIn = await tryResolveBuiltIn(name);
    if (builtIn) {
        return builtIn;
    }

    // 2. Try as npm package. A built-in name is skipped: `terser` would load the
    // raw minifier, which is not a compressor.
    if (!isBuiltInCompressor(name) && !isLocalPath(name)) {
        const npmPackage = await tryResolveNpmPackage(name);
        if (npmPackage) {
            return npmPackage;
        }
    }

    // 3. Try as local file path (throws if file exists but has invalid exports)
    if (isLocalPath(name)) {
        const localFile = await tryResolveLocalFile(name);
        if (localFile) {
            return localFile;
        }
        // tryResolveLocalFile throws for local paths that can't be loaded,
        // so reaching here means it returned null (which shouldn't happen
        // after the isLocalPath guard, but we handle it defensively)
    }

    throw new Error(
        `Could not resolve compressor '${name}'. ` +
            `Is it installed? For local files, use a path starting with './' or '/'.`
    );
}

/**
 * Determines whether a compressor name corresponds to a known built-in compressor.
 *
 * @param name - The compressor identifier (e.g., built-in package name or alias)
 * @returns `true` if the name corresponds to a known built-in compressor, `false` otherwise.
 */
export function isBuiltInCompressor(name: string): boolean {
    return resolveAlias(name) in KNOWN_COMPRESSOR_EXPORTS;
}

/**
 * Return the known exported symbol name for a built-in compressor package.
 *
 * @deprecated Removed in v12. Use `getCompressorEntry(name)?.exportName` instead; it does not resolve aliases such as `gcc`.
 * @param name - The compressor package name (for example, `"esbuild"`, `"terser"`)
 * @returns The export name used by the built-in package, or `undefined` if the compressor is not a known built-in
 */
export function getKnownExportName(name: string): string | undefined {
    return KNOWN_COMPRESSOR_EXPORTS[resolveAlias(name)];
}
