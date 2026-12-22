/*! node-minify
 * MIT Licensed
 */

import { describe, expect, test, vi } from "vitest";
import { htmlMinifier } from "../src/index.ts";

// html-minifier-next warns about an unknown option once per process. Vitest runs
// each test file in its own process, so no other call may be added to this file.
describe("Package: html-minifier warnings", () => {
    test("should not log an unknown option warning with default options", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const content = "<p>a</p>";

        await htmlMinifier({
            settings: { compressor: htmlMinifier, content },
            content,
        });

        expect(warn).not.toHaveBeenCalledWith(
            expect.stringContaining("Ignoring unknown or deprecated option")
        );
        warn.mockRestore();
    });
});
