/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import { describe, expect, test } from "vitest";
import { stripJson } from "../src/strip.ts";

describe("stripJson", () => {
    test.each([
        ["whitespace", '{\r\n\t"a" : [ 1 , 2 ]\n}\n', '{"a":[1,2]}'],
        ["trailing spaces", '{"a": 1}  ', '{"a":1}'],
        ["a value without quotes", " 123 ", "123"],
        ["empty input", "", ""],
        ["line comments", '// x\n{"a": 1, // "y"\r\n"b": 2}', '{"a":1,"b":2}'],
        ["a line comment at the end", '{"a": 1} // end', '{"a":1}'],
        ["block comments", '{/* "x" // */"a": /* \n * */ 1}', '{"a":1}'],
        ["an unclosed block comment", '{"a": 1} /* end', '{"a":1}'],
    ])("should remove %s", (_name, input, expected) => {
        expect(stripJson(input)).toBe(expected);
    });

    test.each([
        ["whitespace", '"a  b"'],
        ["comment markers", '"// /* x */"'],
        ["an escaped quote", String.raw`"a \" // b"`],
        ["an escaped backslash at the end", String.raw`"a\\"`],
        ["an escaped backslash and quote", String.raw`"a\\\" /* b"`],
    ])("should keep %s in strings", (_name, value) => {
        expect(stripJson(`{ ${value} : ${value} } // x`)).toBe(
            `{${value}:${value}}`
        );
    });

    test("should handle a string with many escapes", () => {
        const json = JSON.stringify('\\"'.repeat(1_000_000));
        expect(stripJson(` ${json} `) === json).toBe(true);
    });
});
