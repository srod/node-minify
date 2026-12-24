// Turns the output of docs/benchmark/run.ts into what the pages show.
import data from "../data/benchmark.json";
import {
    type Compressor,
    FILE_TYPES,
    type FileType,
    getCompressor,
} from "./compressors.ts";

interface Numbers {
    /** Minified size. */
    bytes: number;
    /** Minified size after gzip. */
    gzip: number;
    /** Median time. */
    ms: number;
}

export interface BenchmarkRow extends Numbers {
    compressor: Compressor;
    files: (Numbers & { label: string; before: number })[];
    /** 0.05 means 5% larger after gzip than the smallest. Legacy compressors can be below 0. */
    overSmallest: number;
    /** 2 means twice the time of the fastest. */
    overFastest: number;
}

export interface BenchmarkSet {
    type: FileType;
    label: string;
    /** "jQuery, Vue and D3" */
    fileNames: string;
    /** "jQuery 3.8.0, Vue 3.5.48 and D3 7.9.2" */
    fileVersions: string;
    /** Total size of the files before minifying. */
    before: number;
    /** Smallest first. */
    rows: BenchmarkRow[];
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const joinWords = (words: string[]) =>
    new Intl.ListFormat("en-GB").format(words);

function buildSet(type: FileType): BenchmarkSet {
    const files = data.results.filter((file) => file.type === type);
    // A compressor removed since the last run disappears here without a new one.
    const measured = files[0].rows.filter(({ name }) =>
        FILE_TYPES[type].compressors.some((c) => c === name)
    );
    const rows = measured.map(({ name }) => {
        const perFile = files.map((file) => {
            const row = file.rows.find((r) => r.name === name);
            if (!row) throw new Error(`${name} was not run on ${file.label}`);
            const { bytes, gzip, ms } = row;
            return { label: file.label, before: file.bytes, bytes, gzip, ms };
        });
        return {
            compressor: getCompressor(name),
            files: perFile,
            bytes: sum(perFile.map((f) => f.bytes)),
            gzip: sum(perFile.map((f) => f.gzip)),
            ms: sum(perFile.map((f) => f.ms)),
        };
    });
    const current = rows.filter((r) => r.compressor.status !== "legacy");
    const smallest = Math.min(...current.map((r) => r.gzip));
    const fastest = Math.min(...current.map((r) => r.ms));
    return {
        type,
        label: FILE_TYPES[type].label,
        fileNames: joinWords(files.map((f) => f.label)),
        fileVersions: joinWords(
            files.map((f) => `${f.label} ${f.version}`.trim())
        ),
        before: sum(files.map((f) => f.bytes)),
        rows: rows
            .map((r) => ({
                ...r,
                overSmallest: r.gzip / smallest - 1,
                overFastest: r.ms / fastest,
            }))
            .sort((a, b) => a.gzip - b.gzip),
    };
}

export const BENCHMARKS = (Object.keys(FILE_TYPES) as FileType[]).map(buildSet);

/**
 * Get the benchmarks where a compressor has others to compare with.
 *
 * @param slug - The last part of the compressor's docs URL
 * @returns One set per file type it was measured on
 */
export function rankingsFor(slug: string): BenchmarkSet[] {
    return BENCHMARKS.filter(
        (set) =>
            set.rows.length > 1 &&
            set.rows.some((r) => r.compressor.slug === slug)
    );
}

/** Whether the times come from a busy machine and still need a proper run. */
export const PROVISIONAL = data.provisional;

const date = new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
}).format(new Date(data.date));

export const METHOD = `Measured with node-minify ${data.nodeMinify} and default options on ${date}. Times are ${PROVISIONAL ? "provisional: " : ""}the median of ${data.rounds} runs per file on ${PROVISIONAL ? "a busy" : "an"} ${data.cpu}.`;

const NBSP = "\u00a0";

export function formatSize(bytes: number): string {
    if (bytes >= 999_500) return `${(bytes / 1e6).toFixed(2)}${NBSP}MB`;
    return `${(bytes / 1000).toFixed(bytes < 99_950 ? 1 : 0)}${NBSP}kB`;
}

export function formatTime(ms: number): string {
    if (ms >= 999.5) return `${(ms / 1000).toFixed(1)}${NBSP}s`;
    return `${ms.toFixed(ms < 9.95 ? 1 : 0)}${NBSP}ms`;
}

/** The note beside a size: "smallest", or how much larger it is. */
export function sizeNote({ overSmallest }: BenchmarkRow): string {
    if (overSmallest === 0) return "smallest";
    const sign = overSmallest > 0 ? "+" : "−";
    return `${sign}${(Math.abs(overSmallest) * 100).toFixed(1)}%`;
}

/** The note beside a time: "fastest", or how many times longer it takes. */
export function timeNote({ overFastest }: BenchmarkRow): string {
    if (overFastest === 1) return "fastest";
    return `${overFastest.toFixed(overFastest < 9.95 ? 1 : 0)}×`;
}
