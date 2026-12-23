/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile as writeFileFs } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
    getKnownExportName,
    isBuiltInCompressor,
    isLocalPath,
    resolveCompressor,
    tryResolveBuiltIn,
    tryResolveLocalFile,
    tryResolveNpmPackage,
} from "../src/compressor-resolver.ts";
import { deleteFile, writeFile } from "../src/index.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tmpDir = path.resolve(__dirname, "../../../tests/tmp");
const testCompressorPath = path.join(tmpDir, "test-compressor.mjs");

describe("Package: utils/compressor-resolver", () => {
    const filesToCleanup = new Set<string>();

    afterEach(() => {
        for (const file of filesToCleanup) {
            try {
                if (existsSync(file)) {
                    deleteFile(file);
                }
            } catch {
                // Ignore cleanup errors
            }
        }
        filesToCleanup.clear();
        vi.resetModules();
    });

    describe("isLocalPath", () => {
        test("should return true for relative paths with ./", () => {
            expect(isLocalPath("./compressor.js")).toBe(true);
            expect(isLocalPath("./path/to/file.ts")).toBe(true);
        });

        test("should return true for parent relative paths with ../", () => {
            expect(isLocalPath("../compressor.js")).toBe(true);
            expect(isLocalPath("../../file.mjs")).toBe(true);
        });

        test("should return true for absolute POSIX paths", () => {
            expect(isLocalPath("/usr/local/compressor.js")).toBe(true);
            expect(isLocalPath("/compressor.js")).toBe(true);
        });

        test("should return true for Windows absolute paths", () => {
            expect(isLocalPath("C:\\Users\\file.js")).toBe(true);
            expect(isLocalPath("D:/Projects/comp.ts")).toBe(true);
        });

        test("should return false for npm package names", () => {
            expect(isLocalPath("terser")).toBe(false);
            expect(isLocalPath("@node-minify/terser")).toBe(false);
            expect(isLocalPath("my-package")).toBe(false);
        });
    });

    describe("tryResolveBuiltIn", () => {
        test("should resolve known built-in compressor", async () => {
            const result = await tryResolveBuiltIn("terser");
            expect(result).not.toBeNull();
            expect(result?.compressor).toBeTypeOf("function");
            expect(result?.label).toBe("terser");
            expect(result?.isBuiltIn).toBe(true);
        });

        test("should resolve the 'gcc' alias to google-closure-compiler", async () => {
            const result = await tryResolveBuiltIn("gcc");
            expect(result).not.toBeNull();
            expect(result?.compressor).toBeTypeOf("function");
            expect(result?.label).toBe("google-closure-compiler");
            expect(result?.isBuiltIn).toBe(true);
        });

        test("should return null for unknown compressor name", async () => {
            const result = await tryResolveBuiltIn("unknown-compressor");
            expect(result).toBeNull();
        });

        test("should return null for npm package name", async () => {
            const result = await tryResolveBuiltIn("picocolors");
            expect(result).toBeNull();
        });

        test("should return null when built-in package has no valid compressor export", async () => {
            // Mock import to return a module with no function exports
            vi.doMock("@node-minify/terser", () => ({
                notAFunction: "string value",
                anotherValue: 42,
            }));

            // Re-import to pick up the mock
            const { tryResolveBuiltIn: freshTryResolve } = await import(
                "../src/compressor-resolver.ts"
            );
            const result = await freshTryResolve("terser");
            expect(result).toBeNull();

            // Restore mock so subsequent tests are unaffected
            vi.doUnmock("@node-minify/terser");
        });
    });

    describe("tryResolveNpmPackage", () => {
        test("should resolve installed npm package with function export", async () => {
            const result = await tryResolveNpmPackage("picocolors");
            expect(result).not.toBeNull();
            expect(result?.compressor).toBeTypeOf("function");
            expect(result?.isBuiltIn).toBe(false);
        });

        test("should return null for non-existent package", async () => {
            const result = await tryResolveNpmPackage(
                "non-existent-package-xyz-123"
            );
            expect(result).toBeNull();
        });

        test("should throw for package without valid compressor export", async () => {
            await expect(
                tryResolveNpmPackage("@changesets/types")
            ).rejects.toThrow("doesn't export a valid compressor function");
        });
    });

    describe("tryResolveLocalFile", () => {
        test("should return null for non-local paths", async () => {
            const result = await tryResolveLocalFile("terser");
            expect(result).toBeNull();
        });

        test("should resolve local file with default export", async () => {
            const localPath = path.join(tmpDir, "try-resolve-local.mjs");
            filesToCleanup.add(localPath);
            writeFile({
                file: localPath,
                content: `export default async function({ content }) { return { code: content }; }`,
            });

            const result = await tryResolveLocalFile(localPath);
            expect(result).not.toBeNull();
            expect(result?.compressor).toBeTypeOf("function");
            expect(result?.isBuiltIn).toBe(false);
        });

        test("should throw for non-existent local file", async () => {
            await expect(
                tryResolveLocalFile("./non-existent-file-xyz.js")
            ).rejects.toThrow("Could not load local compressor");
        });

        test("should throw for local file without valid export", async () => {
            const localPath = path.join(tmpDir, "no-valid-export.mjs");
            filesToCleanup.add(localPath);
            writeFile({
                file: localPath,
                content: `export const notAFunction = 42;`,
            });

            await expect(tryResolveLocalFile(localPath)).rejects.toThrow(
                "doesn't export a valid compressor function"
            );
        });
    });

    describe("isBuiltInCompressor", () => {
        test("should return true for known compressors", () => {
            expect(isBuiltInCompressor("terser")).toBe(true);
            expect(isBuiltInCompressor("esbuild")).toBe(true);
            expect(isBuiltInCompressor("uglify-js")).toBe(true);
            expect(isBuiltInCompressor("clean-css")).toBe(true);
        });

        test("should resolve the 'gcc' alias to a built-in", () => {
            expect(isBuiltInCompressor("gcc")).toBe(true);
        });

        test("should return false for unknown compressors", () => {
            expect(isBuiltInCompressor("unknown-compressor")).toBe(false);
            expect(isBuiltInCompressor("my-custom-pkg")).toBe(false);
            expect(isBuiltInCompressor("")).toBe(false);
        });
    });

    describe("getKnownExportName", () => {
        test("should return export name for known compressors", () => {
            expect(getKnownExportName("terser")).toBe("terser");
            expect(getKnownExportName("uglify-js")).toBe("uglifyJs");
            expect(getKnownExportName("google-closure-compiler")).toBe("gcc");
            expect(getKnownExportName("clean-css")).toBe("cleanCss");
        });

        test("should resolve the 'gcc' alias to its export name", () => {
            expect(getKnownExportName("gcc")).toBe("gcc");
        });

        test("should return undefined for unknown compressors", () => {
            expect(getKnownExportName("unknown")).toBeUndefined();
            expect(getKnownExportName("my-custom")).toBeUndefined();
        });
    });

    describe("resolveCompressor", () => {
        describe("built-in compressors", () => {
            test("should resolve terser compressor", async () => {
                const result = await resolveCompressor("terser");
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("terser");
                expect(result.isBuiltIn).toBe(true);
            });

            test("should resolve esbuild compressor", async () => {
                const result = await resolveCompressor("esbuild");
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("esbuild");
                expect(result.isBuiltIn).toBe(true);
            });

            test("should resolve uglify-js compressor", async () => {
                const result = await resolveCompressor("uglify-js");
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("uglify-js");
                expect(result.isBuiltIn).toBe(true);
            });

            test("should resolve clean-css compressor", async () => {
                const result = await resolveCompressor("clean-css");
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("clean-css");
                expect(result.isBuiltIn).toBe(true);
            });
        });

        describe("local file compressors", () => {
            beforeEach(() => {
                filesToCleanup.add(testCompressorPath);
            });

            test("should resolve local file with first function export as fallback", async () => {
                const uniquePath = path.join(
                    tmpDir,
                    "first-fn-export-compressor.mjs"
                );
                filesToCleanup.add(uniquePath);
                const compressorCode = `
                    export const someValue = "not a function";
                    export async function myCustomFn({ content }) {
                        return { code: content.trim() };
                    }
                `;
                writeFile({ file: uniquePath, content: compressorCode });

                const result = await resolveCompressor(uniquePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should resolve local file with default export", async () => {
                const compressorCode = `
                    export default async function({ content }) {
                        return { code: content.replace(/\\s+/g, ' ') };
                    }
                `;
                writeFile({
                    file: testCompressorPath,
                    content: compressorCode,
                });

                const result = await resolveCompressor(testCompressorPath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("test-compressor");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should resolve local file with named 'compressor' export", async () => {
                const uniquePath = path.join(
                    tmpDir,
                    "compressor-export-only.mjs"
                );
                filesToCleanup.add(uniquePath);
                const compressorCode = `
                    export async function compressor({ content }) {
                        return { code: content.toUpperCase() };
                    }
                `;
                writeFile({
                    file: uniquePath,
                    content: compressorCode,
                });

                const result = await resolveCompressor(uniquePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should throw for non-existent local file", async () => {
                await expect(
                    resolveCompressor("./non-existent-file.js")
                ).rejects.toThrow("Could not load local compressor");
            });

            test("should throw for local file without valid export", async () => {
                const uniquePath = path.join(
                    tmpDir,
                    "no-export-compressor.mjs"
                );
                filesToCleanup.add(uniquePath);
                const emptyModule = `export const notAFunction = "hello";`;
                writeFile({ file: uniquePath, content: emptyModule });

                await expect(resolveCompressor(uniquePath)).rejects.toThrow(
                    "doesn't export a valid compressor function"
                );
            });

            test("should resolve local file with camelCase named export matching filename", async () => {
                const uniquePath = path.join(tmpDir, "my-custom-tool");
                filesToCleanup.add(uniquePath);
                const compressorCode = `
                    export async function myCustomTool({ content }) {
                        return { code: content.toLowerCase() };
                    }
                `;
                writeFile({ file: uniquePath, content: compressorCode });

                const result = await resolveCompressor(uniquePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should resolve local file with camelCase named export", async () => {
                const uniquePath = path.join(
                    tmpDir,
                    "camel-case-compressor.mjs"
                );
                filesToCleanup.add(uniquePath);
                const compressorCode = `
                    export async function camelCaseCompressor({ content }) {
                        return { code: content.toLowerCase() };
                    }
                `;
                writeFile({ file: uniquePath, content: compressorCode });

                const result = await resolveCompressor(uniquePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should handle absolute paths", async () => {
                const absolutePath = path.resolve(
                    tmpDir,
                    "absolute-compressor.mjs"
                );
                filesToCleanup.add(absolutePath);
                const compressorCode = `
                    export default async function({ content }) {
                        return { code: content };
                    }
                `;
                writeFile({ file: absolutePath, content: compressorCode });

                const result = await resolveCompressor(absolutePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("absolute-compressor");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should treat Windows-style paths as local files", async () => {
                await expect(
                    resolveCompressor("C:\\Users\\test\\compressor.js")
                ).rejects.toThrow("Could not load local compressor");

                await expect(
                    resolveCompressor("C:/Users/test/compressor.js")
                ).rejects.toThrow("Could not load local compressor");
            });

            test("should resolve relative path with ./ prefix", async () => {
                const relativePath = "./tests/tmp/relative-compressor.mjs";
                const absolutePath = path.resolve(process.cwd(), relativePath);
                filesToCleanup.add(absolutePath);

                const compressorCode = `
                    export default async function({ content }) {
                        return { code: content.trim() };
                    }
                `;
                writeFile({ file: absolutePath, content: compressorCode });

                const result = await resolveCompressor(relativePath);
                expect(result.compressor).toBeTypeOf("function");
                expect(result.label).toBe("relative-compressor");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should throw for relative path without valid export", async () => {
                const relativePath = "./tests/tmp/no-fn-relative.mjs";
                const absolutePath = path.resolve(process.cwd(), relativePath);
                filesToCleanup.add(absolutePath);

                const noFunctionModule = `export const value = 42;`;
                writeFile({ file: absolutePath, content: noFunctionModule });

                await expect(resolveCompressor(relativePath)).rejects.toThrow(
                    `Local file '${relativePath}' doesn't export a valid compressor function`
                );
            });
        });

        describe("npm package compressors", () => {
            test("should throw for non-existent npm package", async () => {
                await expect(
                    resolveCompressor("non-existent-npm-package-12345")
                ).rejects.toThrow("Could not resolve compressor");
            });

            test("should resolve npm package with valid export", async () => {
                const result = await resolveCompressor("picocolors");
                expect(result.compressor).toBeTypeOf("function");
                expect(result.isBuiltIn).toBe(false);
            });

            test("should throw for non-existent scoped npm package", async () => {
                await expect(
                    resolveCompressor("@nonexistent-scope/fake-package")
                ).rejects.toThrow("Could not resolve compressor");
            });

            test("should throw for npm package without function exports", async () => {
                await expect(
                    resolveCompressor("@changesets/types")
                ).rejects.toThrow("doesn't export a valid compressor function");
            });

            test("should throw for local file with syntax error", async () => {
                const syntaxErrorPath = path.join(tmpDir, "syntax-error.mjs");
                filesToCleanup.add(syntaxErrorPath);
                // Invalid JS syntax
                writeFile({
                    file: syntaxErrorPath,
                    content: "export const foo = ;",
                });

                // We need to pass a path that looks local to the resolver logic (absolute path is fine)
                // But resolveCompressor uses process.cwd() for relative paths.
                // Using absolute path is safer for test execution.
                await expect(
                    resolveCompressor(syntaxErrorPath)
                ).rejects.toThrow("Could not load local compressor");
            });
        });

        describe("packages installed only in the working directory", () => {
            let workspace: string;

            beforeEach(async () => {
                workspace = await mkdtemp(path.join(tmpdir(), "nm-workspace-"));
                const packageDir = path.join(
                    workspace,
                    "node_modules/workspace-only-compressor"
                );
                await mkdir(packageDir, { recursive: true });
                await writeFileFs(
                    path.join(packageDir, "package.json"),
                    JSON.stringify({
                        name: "workspace-only-compressor",
                        type: "module",
                        exports: { default: "./index.js" },
                    })
                );
                await writeFileFs(
                    path.join(packageDir, "index.js"),
                    `export async function compressor() { return { code: "from workspace" }; }`
                );
            });

            afterEach(async () => {
                vi.restoreAllMocks();
                vi.doUnmock("@node-minify/terser");
                await rm(workspace, { recursive: true, force: true });
            });

            test("should resolve them from there", async () => {
                vi.spyOn(process, "cwd").mockReturnValue(workspace);

                const { compressor, label } = await resolveCompressor(
                    "workspace-only-compressor"
                );

                expect(label).toBe("workspace-only-compressor");
                await expect(
                    compressor({ settings: { compressor }, content: "" })
                ).resolves.toEqual({ code: "from workspace" });
            });

            test("should not use the raw minifier when its @node-minify package is missing", async () => {
                const rawPackageDir = path.join(
                    workspace,
                    "node_modules/terser"
                );
                await mkdir(rawPackageDir, { recursive: true });
                await writeFileFs(
                    path.join(rawPackageDir, "index.js"),
                    "exports.minify = () => {};"
                );
                vi.spyOn(process, "cwd").mockReturnValue(workspace);
                vi.doMock("@node-minify/terser", () => {
                    throw new Error("not installed");
                });

                await expect(resolveCompressor("terser")).rejects.toThrow(
                    "Could not resolve compressor 'terser'"
                );
            });

            test("should not find them from another directory", async () => {
                await expect(
                    resolveCompressor("workspace-only-compressor")
                ).rejects.toThrow("Could not resolve compressor");
            });
        });

        describe("removed compressors", () => {
            test.each([
                ["babel-minify", "terser"],
                ["uglify-es", "terser"],
                ["yui", "terser or lightningcss"],
                ["sqwish", "lightningcss"],
                ["crass", "lightningcss"],
            ])(
                "AE1: rejects removed '%s' naming '%s'",
                async (name, replacement) => {
                    await expect(resolveCompressor(name)).rejects.toThrow(
                        new Error(
                            `Compressor '${name}' was removed in v11. Use '${replacement}' instead.`
                        )
                    );
                }
            );

            test("AE1: rejects a removed compressor given as its package name", async () => {
                await expect(
                    resolveCompressor("@node-minify/yui")
                ).rejects.toThrow(
                    new Error(
                        "Compressor '@node-minify/yui' was removed in v11. Use 'terser or lightningcss' instead."
                    )
                );
            });

            test("does not reject a supported package name", async () => {
                const resolution = await resolveCompressor(
                    "@node-minify/terser"
                );
                expect(resolution.label).toBe("@node-minify/terser");
                expect(resolution.isBuiltIn).toBe(false);
            });
        });

        describe("error messages", () => {
            test("should suggest local path format for unknown packages", async () => {
                await expect(
                    resolveCompressor("unknown-package")
                ).rejects.toThrow(
                    "For local files, use a path starting with './' or '/'"
                );
            });
        });
    });
});
