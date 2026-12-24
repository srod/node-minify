/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

// Runs the published @node-minify packages, with default options, on real files
// and writes the numbers the docs site shows. See README.md.

import { rmSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { cpus, loadavg, tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { minify } from "@node-minify/core";
import * as cssTree from "css-tree";
import { JSDOM, VirtualConsole } from "jsdom";
import sharp from "sharp";

type FileType = "js" | "css" | "html" | "json" | "svg" | "png";

interface Sample {
    type: FileType;
    label: string;
    path: string;
    /** npm package the file comes from, for its version. */
    pkg?: string;
    /** Whether the output still does what the source does. */
    works: (source: Buffer, output: Buffer) => boolean | Promise<boolean>;
    options?: Record<string, unknown>;
    outputExtension?: string;
}

const HERE = import.meta.dirname;
const OUT = path.join(HERE, "../src/data/benchmark.json");
const modules = (file: string) => path.join(HERE, "node_modules", file);
const assets = (file: string) => path.join(HERE, "../public/static", file);

/** Registry name and export of every compressor, by the file type it is measured on. */
const COMPRESSORS: Record<FileType, Record<string, string>> = {
    js: {
        terser: "terser",
        oxc: "oxc",
        swc: "swc",
        esbuild: "esbuild",
        "google-closure-compiler": "gcc",
        "uglify-js": "uglifyJs",
    },
    css: {
        lightningcss: "lightningCss",
        cssnano: "cssnano",
        esbuild: "esbuild",
        "clean-css": "cleanCss",
        csso: "csso",
    },
    html: { "minify-html": "minifyHtml", "html-minifier": "htmlMinifier" },
    json: { jsonminify: "jsonMinify" },
    svg: { svgo: "svgo" },
    png: { sharp: "sharp" },
};

/** Runs both scripts in a page and compares what an expression that uses them returns. */
const runsTheSame = (expression: string) => {
    const run = (code: Buffer) => {
        const { window } = new JSDOM("<div id=a class=b>x</div>", {
            runScripts: "outside-only",
            // Drops what the scripts log.
            virtualConsole: new VirtualConsole(),
        });
        window.eval(code.toString());
        return window.eval(expression);
    };
    return (source: Buffer, output: Buffer) => run(source) === run(output);
};

const SHORTHANDS: Partial<Record<string, string>> = {
    top: "inset",
    right: "inset",
    bottom: "inset",
    left: "inset",
    "row-gap": "gap",
    "column-gap": "gap",
};

/** Minifiers merge "margin-top" into "margin" and "top" into "inset", and drop prefixes. */
const propertyFamily = (property: string) => {
    if (property.startsWith("--")) return property;
    const name = property.replace(/^-(webkit|moz|ms|o)-/, "");
    return SHORTHANDS[name] ?? name.split("-")[0];
};

/** Every class with the families of properties it sets, such as "btn:padding". */
const classProperties = (code: Buffer) => {
    const found = new Set<string>();
    cssTree.walk(cssTree.parse(code.toString()), (rule) => {
        if (rule.type !== "Rule") return;
        const classes: string[] = [];
        cssTree.walk(rule.prelude, (node) => {
            if (node.type === "ClassSelector") classes.push(node.name);
        });
        cssTree.walk(rule.block, (node) => {
            if (node.type !== "Declaration") return;
            const family = propertyFamily(node.property);
            for (const name of classes) found.add(`${name}:${family}`);
        });
    });
    return [...found].sort().join("\n");
};

/** Visible text plus every link and class. Inline scripts may be rewritten, so they are left out. */
const htmlContent = (code: Buffer) => {
    const { document } = new JSDOM(code.toString()).window;
    for (const el of document.querySelectorAll("script, style")) el.remove();
    const attributes = [
        ...document.querySelectorAll("[class], [href], [src]"),
    ].map((el) =>
        [
            [...el.classList].sort().join(" "),
            el.getAttribute("href"),
            el.getAttribute("src"),
        ].join("|")
    );
    return [document.body.textContent.replace(/\s+/g, ""), ...attributes].join(
        "\n"
    );
};

const same =
    (read: (code: Buffer) => string) => (source: Buffer, output: Buffer) =>
        read(source) === read(output);

/** Draws both images and returns the average difference per color value, from 0 to 255. */
const pixelDifference = async (source: Buffer, output: Buffer) => {
    const [a, b] = await Promise.all(
        [source, output].map((image) =>
            sharp(image)
                .flatten({ background: "#fff" })
                .raw()
                .toBuffer({ resolveWithObject: true })
        )
    );
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
        return Number.POSITIVE_INFINITY;
    }
    let total = 0;
    for (let i = 0; i < a.data.length; i++) {
        total += Math.abs(a.data[i] - b.data[i]);
    }
    return total / a.data.length;
};

const isWebp = async (image: Buffer) =>
    (await sharp(image).metadata()).format === "webp";

const SAMPLES: Sample[] = [
    {
        type: "js",
        label: "jQuery",
        path: modules("jquery/dist/jquery.js"),
        pkg: "jquery",
        works: runsTheSame(
            `jQuery("#a").addClass("c").attr("class") + jQuery.fn.jquery`
        ),
    },
    {
        type: "js",
        label: "Vue",
        path: modules("vue/dist/vue.global.js"),
        pkg: "vue",
        works: runsTheSame(
            "Vue.computed(() => Vue.ref(2).value * 3).value + Vue.version"
        ),
    },
    {
        type: "js",
        label: "D3",
        path: modules("d3/dist/d3.js"),
        pkg: "d3",
        works: runsTheSame(
            `d3.format(",.2f")(d3.sum([1234.5, 2])) + d3.interpolateRgb("red", "blue")(0.5)`
        ),
    },
    {
        type: "css",
        label: "Bootstrap",
        path: modules("bootstrap/dist/css/bootstrap.css"),
        pkg: "bootstrap",
        works: same(classProperties),
    },
    {
        type: "css",
        label: "Bulma",
        path: modules("bulma/css/bulma.css"),
        pkg: "bulma",
        works: same(classProperties),
    },
    {
        type: "html",
        label: "reveal.js demo page",
        path: modules("reveal.js/demo.html"),
        pkg: "reveal.js",
        works: same(htmlContent),
    },
    {
        type: "html",
        label: "HTML5 test page",
        path: modules("html5-test-page/index.html"),
        pkg: "html5-test-page",
        works: same(htmlContent),
    },
    {
        type: "json",
        label: "TypeScript messages",
        path: modules("typescript/lib/fr/diagnosticMessages.generated.json"),
        pkg: "typescript",
        works: same((code) => JSON.stringify(JSON.parse(code.toString()))),
    },
    {
        type: "svg",
        label: "node-minify logo",
        path: assets("node-minify.svg"),
        // Allows rounding only, about 0.01. A missing letter differs by 0.3 or more.
        works: async (source, output) =>
            (await pixelDifference(source, output)) < 0.2,
    },
    {
        type: "png",
        label: "CLI screenshot, PNG to WebP",
        path: path.join(HERE, "samples/cli.png"),
        options: { format: "webp" },
        outputExtension: "webp",
        works: async (source, output) =>
            (await isWebp(output)) &&
            (await pixelDifference(source, output)) < 2,
    },
];

const versionOf = async (pkg: string): Promise<string> =>
    JSON.parse(await readFile(modules(`${pkg}/package.json`), "utf8")).version;

const median = (values: number[]) => {
    const sorted = values.toSorted((a, b) => a - b);
    const middle = sorted.length >> 1;
    return sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;
};
const shuffle = <T>(items: T[]) =>
    items
        .map((item) => ({ item, order: Math.random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ item }) => item);
const round = (ms: number) => Math.round(ms * 100) / 100;
const gzipSize = (code: Buffer) => gzipSync(code, { level: 9 }).length;

const { values: args } = parseArgs({
    options: {
        rounds: { type: "string", default: "7" },
        "allow-busy": { type: "boolean", default: false },
    },
});
const rounds = Number(args.rounds);
if (!Number.isInteger(rounds) || rounds < 1) {
    throw new Error("--rounds must be a whole number above 0");
}

// Other work on the machine makes times useless. The limit on the way out is
// higher because the compressors themselves add load.
const cores = cpus().length;
const isBusy = (limit: number) => loadavg()[0] > limit;
const busyError = (when: string) =>
    new Error(
        `The machine is busy ${when} (load ${loadavg()[0].toFixed(1)}, ${cores} cores), so times would be wrong. Try again later, or pass --allow-busy to save them as provisional.`
    );
const busyAtStart = isBusy(cores / 2);
if (busyAtStart && !args["allow-busy"]) throw busyError("before the run");

const tmp = await mkdtemp(path.join(tmpdir(), "node-minify-bench-"));
process.on("exit", () => rmSync(tmp, { recursive: true, force: true }));
const results = [];

for (const sample of SAMPLES) {
    const source = await readFile(sample.path);
    const compressors = await Promise.all(
        Object.entries(COMPRESSORS[sample.type]).map(
            async ([name, exported]) => ({
                name,
                run: (await import(`@node-minify/${name}`))[exported],
                times: [] as number[],
                output: path.join(
                    tmp,
                    `${name}.${sample.outputExtension ?? sample.type}`
                ),
            })
        )
    );

    // Round 0 warms up and is not counted. Each round has its own random order, so
    // that work left behind by one compressor doesn't always slow the same next one.
    for (let n = 0; n <= rounds; n++) {
        for (const c of shuffle(compressors)) {
            const start = performance.now();
            await minify({
                compressor: c.run,
                input: sample.path,
                output: c.output,
                ...(sample.type === "js" || sample.type === "css"
                    ? { type: sample.type }
                    : {}),
                ...(sample.options ? { options: sample.options } : {}),
            });
            if (n > 0) c.times.push(performance.now() - start);
        }
    }

    const version = sample.pkg ? await versionOf(sample.pkg) : "";
    console.log(`\n${sample.label} ${version} (${source.length} bytes)`);
    const rows = [];
    for (const { name, output, times } of compressors) {
        const code = await readFile(output);
        if (!(await sample.works(source, code))) {
            throw new Error(
                `${name} broke ${sample.label}: the output no longer matches the source`
            );
        }
        const row = {
            name,
            bytes: code.length,
            // Servers don't gzip images: they are already compressed.
            gzip: sample.type === "png" ? code.length : gzipSize(code),
            ms: round(median(times)),
            min: round(Math.min(...times)),
            max: round(Math.max(...times)),
        };
        console.log(
            `  ${name.padEnd(24)} ${row.bytes} bytes, ${row.gzip} gzipped, ${row.ms} ms (${row.min} to ${row.max})`
        );
        rows.push(row);
    }
    results.push({
        type: sample.type,
        label: sample.label,
        version,
        bytes: source.length,
        rows,
    });
}

const busyAtEnd = isBusy(cores);
if (busyAtEnd && !args["allow-busy"]) throw busyError("after the run");

const data = {
    date: new Date().toISOString().slice(0, 10),
    nodeMinify: await versionOf("@node-minify/core"),
    cpu: cpus()[0].model,
    node: process.versions.node,
    rounds,
    provisional: busyAtStart || busyAtEnd,
    results,
};
await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, `${JSON.stringify(data, null, 4)}\n`);
console.log(`\nSaved ${path.relative(process.cwd(), OUT)}`);
// google-closure-compiler can keep the process alive.
process.exit(0);
