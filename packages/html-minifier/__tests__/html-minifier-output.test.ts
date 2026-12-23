/*! node-minify
 * MIT Licensed
 */

import { describe, expect, test } from "vitest";
import { htmlMinifier } from "../src/index.ts";

async function minifyHtml(
    content: string,
    options?: Record<string, unknown>
): Promise<string | undefined> {
    const result = await htmlMinifier({
        settings: { compressor: htmlMinifier, content, options },
        content,
    });
    return result.code;
}

const typed =
    '<script type="text/javascript">a()</script><style type="text/css">p{color:red}</style><link type="text/css" rel="stylesheet" href="a.css"><script type="text/template"><p>x</p></script>';
const typesRemoved =
    "<script>a()</script><style>p{color:red}</style><link rel=stylesheet href=a.css><script type=text/template><p>x</p></script>";
const typesKept =
    "<script type=text/javascript>a()</script><style type=text/css>p{color:red}</style><link type=text/css rel=stylesheet href=a.css><script type=text/template><p>x</p></script>";

const conditionals = `<div>
  <!--[if IE]><p>ie</p><![endif]-->
  <!--[if !IE]><!--><p>a</p><!--<![endif]-->
  <![if !IE]><p>b</p><![endif]>
  <!--! x -->
  <!--keep-->
  <!-- y -->
</div>`;
const keptConditionals =
    "<!--[if IE]><p>ie</p><![endif]--><!--[if !IE]><!--><p>a</p><!--<![endif]--><![if !IE]><p>b</p><![endif]>";

const classes = '<p class="z a">1</p><p class="a z">2</p><p class="z b">3</p>';
const classesSorted = '<p class="z a">1<p class="z a">2<p class="z b">3';
const classesUnsorted = '<p class="z a">1<p class="a z">2<p class="z b">3';

describe("Package: html-minifier output", () => {
    test("should remove default type attributes and keep other types", async () => {
        expect(await minifyHtml(typed)).toBe(typesRemoved);
    });

    test("should minify JSON scripts and add missing end tags", async () => {
        const content =
            '<script type="application/ld+json">\n  { "@context": "https://schema.org", "name": "x" }\n</script><div>a';

        expect(await minifyHtml(content)).toBe(
            '<script type=application/ld+json>{"@context":"https://schema.org","name":"x"}</script><div>a</div>'
        );
    });

    test("should not turn a quoted end tag attribute into markup", async () => {
        const content = '<b>x</b a="><img src=x onerror=alert(1)>">y';

        expect(await minifyHtml(content)).toBe("<b>x</b>y");
    });

    test("should not decode a CSS escape that would end noscript", async () => {
        const content =
            '<noscript><style>a::after{content:"\\3c /noscript><img src=x onerror=alert(1)>"}</style></noscript>';

        expect(await minifyHtml(content)).toBe(
            '<noscript><style>a:after{content:"\\3c /noscript><img src=x onerror=alert(1)>"}</style></noscript>'
        );
    });

    test("should keep conditional comments and ! comments by default", async () => {
        expect(await minifyHtml(conditionals)).toBe(
            `<div>${keptConditionals}<!--! x --></div>`
        );
    });

    test("should keep conditional comments with user ignoreCustomComments", async () => {
        const ignoreCustomComments = [/^keep/];

        expect(await minifyHtml(conditionals, { ignoreCustomComments })).toBe(
            `<div>${keptConditionals}<!--keep--></div>`
        );
        expect(ignoreCustomComments).toEqual([/^keep/]);
    });

    test("should accept ignoreCustomComments patterns as strings", async () => {
        expect(
            await minifyHtml(conditionals, {
                ignoreCustomComments: ["^keep"],
            })
        ).toBe(`<div>${keptConditionals}<!--keep--></div>`);
    });

    test("should translate sortClassName", async () => {
        expect(await minifyHtml(classes, { sortClassName: true })).toBe(
            classesSorted
        );
    });

    test.each(["removeScriptTypeAttributes", "removeStyleLinkTypeAttributes"])(
        "should keep all type attributes when %s is false",
        async (name) => {
            expect(await minifyHtml(typed, { [name]: false })).toBe(typesKept);
        }
    );

    test.each(["removeScriptTypeAttributes", "removeStyleLinkTypeAttributes"])(
        "should remove default types when %s is true",
        async (name) => {
            expect(await minifyHtml(typed, { [name]: true })).toBe(
                typesRemoved
            );
        }
    );

    test.each(["removeScriptTypeAttributes", "removeStyleLinkTypeAttributes"])(
        "should keep all type attributes when %s is null",
        async (name) => {
            expect(await minifyHtml(typed, { [name]: null })).toBe(typesKept);
        }
    );

    test("should treat null options as no options", async () => {
        const result = await htmlMinifier({
            settings: {
                compressor: htmlMinifier,
                content: typed,
                // @ts-expect-error testing invalid input: options is null
                options: null,
            },
            content: typed,
        });

        expect(result.code).toBe(typesRemoved);
    });

    test("should prefer removeDefaultTypeAttributes over the old names", async () => {
        expect(
            await minifyHtml(typed, {
                removeDefaultTypeAttributes: true,
                removeScriptTypeAttributes: false,
                removeStyleLinkTypeAttributes: false,
            })
        ).toBe(typesRemoved);
        expect(
            await minifyHtml(typed, {
                removeDefaultTypeAttributes: false,
                removeScriptTypeAttributes: true,
                removeStyleLinkTypeAttributes: true,
            })
        ).toBe(typesKept);
    });

    test("should prefer sortClassNames over sortClassName", async () => {
        expect(
            await minifyHtml(classes, {
                sortClassName: false,
                sortClassNames: true,
            })
        ).toBe(classesSorted);
        expect(
            await minifyHtml(classes, {
                sortClassName: true,
                sortClassNames: false,
            })
        ).toBe(classesUnsorted);
    });
});
