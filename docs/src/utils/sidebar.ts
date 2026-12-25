import {
    type Compressor,
    currentCompressors,
    LEGACY_COMPRESSORS,
} from "./compressors.ts";

const page = (label: string, slug: string) => ({ label, slug });
const compressorPages = (compressors: Compressor[]) =>
    compressors.map((c) => page(c.slug, `compressors/${c.slug}`));

/** Compressor pages are listed from the registry, so a new one only needs its page. */
export const sidebar = [
    { label: "Compare compressors", link: "/" },
    {
        label: "Start here",
        items: [
            page("Introduction", "introduction"),
            page("Getting started", "getting-started"),
            page("Options", "options"),
        ],
    },
    { label: "JavaScript", items: compressorPages(currentCompressors("js")) },
    { label: "CSS", items: compressorPages(currentCompressors("css")) },
    {
        label: "HTML and JSON",
        items: compressorPages(currentCompressors("html", "json")),
    },
    {
        label: "Images",
        items: compressorPages(currentCompressors("png", "svg")),
    },
    {
        label: "Legacy",
        collapsed: true,
        items: compressorPages(LEGACY_COMPRESSORS),
    },
    {
        label: "Run and extend",
        items: [
            page("CLI", "cli"),
            page("GitHub Action", "github-action"),
            page("Benchmark", "benchmark"),
            page("Custom compressors", "custom-compressors"),
        ],
    },
    {
        label: "Upgrade",
        items: [
            page("To v11", "guides/v11-migration"),
            page("To v10", "guides/v10-migration"),
        ],
    },
];
