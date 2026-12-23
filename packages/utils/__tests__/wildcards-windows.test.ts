/*! node-minify wildcards tests - MIT Licensed */

import os from "node:os";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { wildcards } from "../src/wildcards.ts";

describe("wildcards() on Windows", () => {
    beforeEach(() => {
        vi.spyOn(os, "platform").mockReturnValue("win32");
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test("keeps brackets in an array of plain paths", () => {
        expect(wildcards(["app (1)/first.js", "app (1)/[id].js"])).toEqual({
            input: ["app (1)/first.js", "app (1)/[id].js"],
        });
    });

    test("uses forward slashes in an array of plain paths", () => {
        expect(wildcards(["src\\first.js", "src\\second.js"])).toEqual({
            input: ["src/first.js", "src/second.js"],
        });
    });
});
