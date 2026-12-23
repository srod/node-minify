---
"@node-minify/html-minifier": patch
---

Security fix: replace `html-minifier-next` 4 with `html-minifier` 5.6.1, its maintained continuation, which fixes cross-site scripting and denial-of-service holes.

Fixed advisories:

- Cross-site scripting: GHSA-rhj3-8v7v-9x9v, GHSA-8qm5-hj8f-2jcg, GHSA-82cr-xv6r-xmmx and GHSA-34rq-ghfm-r98r, plus GHSA-64vc-xmc6-68xc with `minifyURLs` and GHSA-w94h-pxwq-2r67 with `processScripts`.
- Denial of service: GHSA-8hjf-fpv2-qp3w and GHSA-9wmg-23wv-h297.

With the default options, default `type` attributes are still removed, JSON scripts are still minified, missing end tags are still added and IE conditional comments are still kept, also when you pass your own `ignoreCustomComments`.

`sortClassName`, `removeScriptTypeAttributes` and `removeStyleLinkTypeAttributes` still work. If either type option is falsy (such as `false` or `null`), default `type` attributes are now kept on `script`, `style` and `link` elements.

`processConditionalComments`, `html5`, `customFragmentQuantifierLimit` and `name` no longer have an effect and log a warning. If you set `processConditionalComments`, markup inside conditional comments is no longer minified.

Output changes you may notice:

- Spaces around inline elements such as `<code>` are kept instead of running words together.
- `<meta http-equiv="X-UA-Compatible">` is removed.
- `rel="shortcut icon"` becomes `rel=icon`.
- Duplicate attributes and duplicate class names are dropped.
- The `xmlns` attribute is removed from inline SVG.
- `crossorigin="anonymous"` becomes `crossorigin`.
- Large numbers in JSON scripts keep their precision.
- JSON in `<style type="application/json">` is no longer minified.
- Without `<!DOCTYPE html>`, `</p>` before a `<table>` is now kept.
- Invalid or unclosed markup can be serialized differently.
- A stray quote right after an attribute value (`<a href="x""target="_blank">`) is now a parse error. Set `continueOnParseError: true` to minify such pages anyway.
- A style sheet or `style` attribute that Lightning CSS can't fully parse (such as `*zoom: 1` or `@tailwind`) is kept as written, where rules could be dropped before.
- An attribute that a `style` element on the page selects (such as `input[type=text]`) is no longer removed as redundant or empty.
- More scripts and style sheets that contain template tags (such as `<?= $x ?>`) are kept as written.
- The contents of `preset` changed: for example, `comprehensive` no longer sorts attributes, now merges consecutive `style` elements and self-closes empty SVG elements, and `conservative` keeps the case of tag names.
- An object passed to `minifySVG` is now an SVGO configuration, so old keys such as `precision` are ignored.
- An object passed to `minifyURLs` only reads `site`.
- `minifyURLs` writes links on the same site root-relative (`/blog/post.html`, not `post.html`).

This package now requires Node.js >=22.13, the minimum that `html-minifier` 5 supports.
