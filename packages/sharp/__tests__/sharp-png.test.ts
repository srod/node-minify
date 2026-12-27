/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { readFileSync } from "node:fs";
import realSharp from "sharp";
import { describe, expect, test } from "vitest";
import { filesImages } from "../../../tests/files-path.ts";
import { sharp } from "../src/index.ts";

const png = readFileSync(filesImages.filePNG);

describe("Package: sharp PNG output (real library)", () => {
    test("keeps PNG output unchanged by default", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: { format: "png" },
            },
            content: png,
        });

        const expected = await realSharp(png)
            .png({ compressionLevel: 6 })
            .toBuffer();

        expect(result.buffer?.equals(expected)).toBe(true);
    });

    test("enables palette compression when requested", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: { format: "png", palette: true },
            },
            content: png,
        });

        const metadata = await realSharp(result.buffer).metadata();

        expect(metadata.format).toBe("png");
        expect(metadata.isPalette).toBe(true);
    });

    test("applies quality when palette is enabled", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: {
                    format: "png",
                    palette: true,
                    quality: 1,
                },
            },
            content: png,
        });

        const expected = await realSharp(png)
            .png({
                compressionLevel: 6,
                palette: true,
                quality: 1,
            })
            .toBuffer();

        expect(result.buffer?.equals(expected)).toBe(true);
    });

    test("ignores quality without palette", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: {
                    format: "png",
                    quality: 20,
                },
            },
            content: png,
        });

        const expected = await realSharp(png)
            .png({ compressionLevel: 6 })
            .toBuffer();

        expect(result.buffer?.equals(expected)).toBe(true);
    });

    test("ignores quality when palette is explicitly disabled", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: {
                    format: "png",
                    palette: false,
                    quality: 80,
                },
            },
            content: png,
        });

        const expected = await realSharp(png)
            .png({ compressionLevel: 6 })
            .toBuffer();

        expect(result.buffer?.equals(expected)).toBe(true);
    });

    test("maps effort to compressionLevel without enabling palette", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: {
                    format: "png",
                    effort: 9,
                },
            },
            content: png,
        });

        const expected = await realSharp(png)
            .png({ compressionLevel: 9 })
            .toBuffer();

        expect(result.buffer?.equals(expected)).toBe(true);
    });

    test("preserves PNG output in mixed-format conversions", async () => {
        const result = await sharp({
            settings: {
                compressor: sharp,
                options: {
                    formats: ["webp", "png"],
                    quality: 80,
                },
            },
            content: png,
        });

        const pngOutput = result.outputs?.find(
            (output) => output.format === "png"
        );

        const expected = await realSharp(png)
            .png({ compressionLevel: 6 })
            .toBuffer();

        const content = pngOutput?.content;
        expect(Buffer.isBuffer(content) && content.equals(expected)).toBe(true);
    });
});
