/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

// A quote, or something to remove: a comment (closed or not) or whitespace.
const TOKEN = /"|\/\/[^\n\r]*|\/\*[\s\S]*?(?:\*\/|$)|\s+/g;

/**
 * Removes comments and whitespace outside strings from JSON.
 *
 * @param json - JSON text, with or without comments
 * @returns The JSON text without comments and insignificant whitespace
 */
export function stripJson(json: string): string {
    let result = "";
    let from = 0;
    TOKEN.lastIndex = 0;

    for (let match = TOKEN.exec(json); match; match = TOKEN.exec(json)) {
        if (match[0] === '"') {
            TOKEN.lastIndex = findStringEnd(json, TOKEN.lastIndex);
            continue;
        }
        result += json.slice(from, match.index);
        from = TOKEN.lastIndex;
    }
    return result + json.slice(from);
}

/**
 * Finds where the string that starts before `start` ends.
 *
 * @param json - JSON text
 * @param start - Index of the first character after the opening quote
 * @returns Index after the closing quote, or the length of the text without one
 */
function findStringEnd(json: string, start: number): number {
    let quote = json.indexOf('"', start);
    while (quote !== -1) {
        let backslashes = 0;
        while (
            quote - backslashes > start &&
            json[quote - backslashes - 1] === "\\"
        ) {
            backslashes++;
        }
        if (backslashes % 2 === 0) {
            return quote + 1;
        }
        quote = json.indexOf('"', quote + 1);
    }
    return json.length;
}
