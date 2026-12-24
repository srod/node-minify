/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, test } from "vitest";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const cliEntry = path.join(repoRoot, "packages/cli/src/bin/cli.ts");

describe("cli benchmark command", () => {
    test("should emit clean JSON and benchmark defaults when compressors are not provided", async () => {
        const { stdout, stderr } = await execFileAsync(
            "bun",
            [
                cliEntry,
                "benchmark",
                "tests/fixtures/es5/fixture-1.js",
                "--format",
                "json",
                "--iterations",
                "1",
            ],
            {
                cwd: repoRoot,
            }
        );

        expect(stderr).toBe("");

        const trimmedStdout = stdout.trim();
        const parsed = JSON.parse(trimmedStdout) as {
            files: Array<{
                results: Array<{ compressor: string }>;
            }>;
        };

        expect(
            parsed.files[0]?.results.map((result) => result.compressor)
        ).toEqual(["terser", "esbuild", "swc", "oxc"]);
    }, 60000);

    test("should write JSON report to -o and keep stdout empty", async () => {
        const tempDir = await mkdtemp(
            path.join(os.tmpdir(), "node-minify-cli-bench-")
        );
        const outputPath = path.join(tempDir, "r.json");

        try {
            const { stdout, stderr } = await execFileAsync(
                "bun",
                [
                    cliEntry,
                    "benchmark",
                    "tests/fixtures/es5/fixture-1.js",
                    "-c",
                    "terser",
                    "-f",
                    "json",
                    "-o",
                    outputPath,
                ],
                {
                    cwd: repoRoot,
                }
            );

            expect(stdout).toBe("");
            expect(stderr).toBe("");

            const content = await readFile(outputPath, "utf-8");
            const parsed = JSON.parse(content) as {
                files: Array<{
                    results: Array<{ compressor: string }>;
                }>;
                summary: Record<string, string>;
            };

            expect(
                parsed.files[0]?.results.map((result) => result.compressor)
            ).toEqual(["terser"]);
            expect(parsed.summary).toBeDefined();
        } finally {
            await rm(tempDir, { recursive: true, force: true });
        }
    }, 60000);

    test("should print the report and exit with 1 when every compressor fails", async () => {
        const error = await execFileAsync(
            "bun",
            [
                cliEntry,
                "benchmark",
                "tests/fixtures/es5/fixture-1.js",
                "-c",
                "missing-compressor-a,missing-compressor-b",
                "-f",
                "json",
            ],
            { cwd: repoRoot }
        ).then(
            () => null,
            (err: { code: number; stdout: string }) => err
        );

        expect(error?.code).toBe(1);
        const parsed = JSON.parse(error?.stdout ?? "") as {
            files: Array<{ results: Array<{ success: boolean }> }>;
        };
        expect(
            parsed.files[0]?.results.map((result) => result.success)
        ).toEqual([false, false]);
    }, 60000);

    test("should exit with 0 when at least one compressor succeeds", async () => {
        const { stdout } = await execFileAsync(
            "bun",
            [
                cliEntry,
                "benchmark",
                "tests/fixtures/es5/fixture-1.js",
                "-c",
                "missing-compressor,terser",
                "-f",
                "json",
            ],
            { cwd: repoRoot }
        );

        const parsed = JSON.parse(stdout) as {
            files: Array<{ results: Array<{ success: boolean }> }>;
        };
        expect(
            parsed.files[0]?.results.map((result) => result.success)
        ).toEqual([false, true]);
    }, 60000);

    test.each(["-o", "-c", "-t", "-f", "-n"])(
        "should reject %s without a value before benchmarking",
        async (flag) => {
            const error = await execFileAsync(
                "bun",
                [
                    cliEntry,
                    "benchmark",
                    "tests/fixtures/es5/fixture-1.js",
                    flag,
                ],
                { cwd: repoRoot }
            ).then(
                () => null,
                (err: { code: number; stderr: string }) => err
            );

            expect(error?.code).toBe(1);
            expect(error?.stderr).toContain("argument missing");
        },
        60000
    );
});
