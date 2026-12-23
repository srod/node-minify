// The compressors the docs show. Names, status, exports and v12 replacements come
// from the registry the packages themselves use, read from source so that the docs
// build without building the packages first.
import {
    COMPRESSOR_REGISTRY,
    type CompressorEntry,
    type CompressorName,
} from "../../../packages/utils/src/compressor-registry.ts";

export type FileType = "js" | "css" | "html" | "json" | "svg" | "png";

interface FileTypeInfo {
    label: string;
    /** Extensions used in the example code. */
    input: string;
    output: string;
    /** In the order the sidebar lists them. */
    compressors: readonly CompressorName[];
}

export const FILE_TYPES: Record<FileType, FileTypeInfo> = {
    js: {
        label: "JavaScript",
        input: "js",
        output: "js",
        compressors: [
            "terser",
            "oxc",
            "swc",
            "esbuild",
            "google-closure-compiler",
            "uglify-js",
        ],
    },
    css: {
        label: "CSS",
        input: "css",
        output: "css",
        compressors: [
            "lightningcss",
            "cssnano",
            "esbuild",
            "clean-css",
            "csso",
        ],
    },
    html: {
        label: "HTML",
        input: "html",
        output: "html",
        compressors: ["minify-html", "html-minifier"],
    },
    json: {
        label: "JSON",
        input: "json",
        output: "json",
        compressors: ["jsonminify"],
    },
    png: {
        label: "Photos",
        input: "png",
        output: "webp",
        compressors: ["sharp", "imagemin"],
    },
    svg: {
        label: "SVG",
        input: "svg",
        output: "svg",
        compressors: ["svgo"],
    },
};

/** Compressors that don't minify any file type, so they appear only in the sidebar. */
const WITHOUT_FILE_TYPE: readonly CompressorName[] = ["no-compress"];

const DISPLAY_NAMES: Partial<Record<string, string>> = {
    "google-closure-compiler": "Google Closure Compiler",
};

export interface Compressor {
    /** Name in the registry. */
    name: string;
    /** Name shown in tables and headings. */
    label: string;
    /** Last part of the docs URL. */
    slug: string;
    packageName: string;
    exportName: string;
    status: "recommended" | "supported" | "legacy";
    /** What to use instead, for a compressor that is removed in v12. */
    replacement?: string;
}

const COMPRESSORS: Compressor[] = COMPRESSOR_REGISTRY.flatMap(
    (entry: CompressorEntry) => {
        const { name, status, packageName, exportName, replacement } = entry;
        if (status === "removed" || !exportName) return [];
        return {
            name,
            label: DISPLAY_NAMES[name] ?? name,
            slug: entry.aliases?.[0] ?? name,
            packageName,
            exportName,
            status,
            replacement,
        };
    }
);

const listed = new Set<string>([
    ...Object.values(FILE_TYPES).flatMap((type) => type.compressors),
    ...WITHOUT_FILE_TYPE,
]);
const missing = COMPRESSORS.filter((c) => !listed.has(c.name));
if (missing.length > 0) {
    throw new Error(
        `Add ${missing.map((c) => c.name).join(", ")} to FILE_TYPES in docs/src/utils/compressors.ts`
    );
}

/**
 * Get a compressor by its registry name.
 *
 * @param name - The registry name, such as "terser"
 * @returns The compressor
 */
export function getCompressor(name: string): Compressor {
    const found = COMPRESSORS.find((c) => c.name === name);
    if (!found) throw new Error(`No shipped compressor is called ${name}`);
    return found;
}

/**
 * Get the compressors of some file types.
 *
 * @param types - The file types
 * @returns The current ones, without the legacy ones
 */
export function currentCompressors(...types: FileType[]): Compressor[] {
    return types
        .flatMap((type) => FILE_TYPES[type].compressors)
        .map(getCompressor)
        .filter((c) => c.status !== "legacy");
}

export const LEGACY_COMPRESSORS = COMPRESSORS.filter(
    (c) => c.status === "legacy"
);

/** How many compressors are not legacy. */
export const CURRENT_COUNT = COMPRESSORS.length - LEGACY_COMPRESSORS.length;

export const docsUrl = (c: Compressor) => `/compressors/${c.slug}/`;

export const statusLabel = (c: Compressor) =>
    c.replacement
        ? "Gone in v12"
        : c.status[0].toUpperCase() + c.status.slice(1);

export const installCommand = (c: Compressor) =>
    `npm install @node-minify/core ${c.packageName}`;

/**
 * Build the example code for a compressor.
 *
 * @param c - The compressor
 * @param type - The file type to use in the example
 * @returns JavaScript source
 */
export function usageExample(c: Compressor, type: FileType): string {
    const { input, output } = FILE_TYPES[type];
    // A compressor for several file types can't tell which one it gets.
    const handled = Object.values(FILE_TYPES).filter((t) =>
        t.compressors.some((name) => name === c.name)
    );
    const typeLine = handled.length > 1 ? `\n  type: '${type}',` : "";
    return `import { minify } from '@node-minify/core';
import { ${c.exportName} } from '${c.packageName}';

await minify({
  compressor: ${c.exportName},${typeLine}
  input: 'src/app.${input}',
  output: 'dist/app.${output}'
});`;
}
