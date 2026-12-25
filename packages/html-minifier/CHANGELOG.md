# @node-minify/html-minifier

## 11.1.3

### Patch Changes

- Updated `@node-minify/*` dependencies to 11.1.3.

## 11.1.2

### Patch Changes

- Updated `@node-minify/*` dependencies to 11.1.2.

## 11.1.1

### Patch Changes

- [`d31e489`](https://github.com/srod/node-minify/commit/d31e489dc12c7df09b88f2a1b60e34c64636312e): Security fix: replace `html-minifier-next` 4 with `html-minifier` 5.6.1, its maintained continuation, which fixes cross-site scripting and denial-of-service holes.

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

- Updated `@node-minify/*` dependencies to 11.1.1.

## 11.1.0

### Patch Changes

- Updated dependencies [40b0a9e]
- Updated dependencies [a701d3c]
- Updated dependencies [9da123b]
- Updated dependencies [8e88aec]
- Updated dependencies [8258abb]
- Updated dependencies [f80a2a3]
  - @node-minify/utils@11.1.0

## 11.0.2

### Patch Changes

- @node-minify/utils@11.0.2

## 11.0.1

### Patch Changes

- @node-minify/utils@11.0.1

## 11.0.0

### Patch Changes

- @node-minify/utils@11.0.0

## 10.5.0

### Patch Changes

- 1acf60e: chore(deps): refresh workspace dependencies

  Update dependency ranges across the docs site, GitHub Action package, and published minifier wrappers.
  Align Bun pins used in CI with the repo package manager version and keep the docs CSS compatible with newer lint rules.

- Updated dependencies [43c11f7]
- Updated dependencies [1d5e3ee]
- Updated dependencies [c21e335]
  - @node-minify/utils@10.5.0

## 10.4.0

### Patch Changes

- Updated dependencies [2e64877]
- Updated dependencies [3d4d2d0]
- Updated dependencies [0a51025]
  - @node-minify/utils@10.4.0

## 10.3.0

### Patch Changes

- Updated dependencies [1e06c03]
  - @node-minify/utils@10.3.0

## 10.2.0

### Patch Changes

- Updated dependencies [3c98739]
  - @node-minify/utils@10.2.0

## 10.1.1

### Patch Changes

- eb785b0: Fix npm install error caused by unresolved workspace:\* references in published packages
- Updated dependencies [eb785b0]
  - @node-minify/utils@10.1.1

## 10.1.0

### Patch Changes

- @node-minify/utils@10.1.0

## 10.0.2

### Patch Changes

- 156a53d: test: verify OIDC publishing with fixed workflow config
- Updated dependencies [156a53d]
  - @node-minify/utils@10.0.2

## 10.0.1

### Patch Changes

- d722b73: test: verify OIDC publishing with fixed workflow config
- Updated dependencies [d722b73]
  - @node-minify/utils@10.0.1

## 10.0.0

### Major Changes

- 4406c0c: ## v10.0.0

  ### Breaking Changes

  - **ESM Only**: The package is now pure ESM. Requires Node.js 20+.
  - **Async API**: Callback support has been removed. All `minify()` calls must use `await` or `.then()`.
  - **Named Exports**: All packages now use named exports (e.g., `import { minify } from '@node-minify/core'`).
  - **Sync/Async Split**: Sync functions have been removed or split.
  - **Deprecations**:
    - `@node-minify/babel-minify` (deprecated)
    - `@node-minify/uglify-es` (deprecated)
    - `@node-minify/yui` (deprecated)
    - `@node-minify/sqwish` (deprecated)
    - `@node-minify/crass` (deprecated)

  ### Features & Improvements

  - **Build System**: Switched from `tsup` to `tsdown` for faster and more reliable builds.
  - **Core**: Moved file I/O operations from compressors to core for better consistency.
  - **Output**: Support for array output with input/output validation.
  - **Security**: Replaced `html-minifier` with `html-minifier-next`.
  - **Typings**: Improved TypeScript definitions and coverage.
  - **Dependencies**: Updated all dependencies.

  ### Bug Fixes

  - Fixed various import issues and build warnings.
  - Corrected explicit file extensions in imports.

### Patch Changes

- Updated dependencies [4406c0c]
  - @node-minify/utils@10.0.0

## 10.0.0-next.0

### Major Changes

- 4406c0c: Bump version 10.0.0 next

### Patch Changes

- Updated dependencies [4406c0c]
  - @node-minify/utils@10.0.0-next.0

## 9.0.2

### Patch Changes

- e5a9ccb: Replace html-minifier with html-minifier-next to fix security vulnerability (CVE in upstream html-minifier)

## 9.0.1

### Patch Changes

- c4fcf63: Fixing packages exports and mkdirp import
- Updated dependencies [c4fcf63]
  - @node-minify/utils@9.0.1

## 9.0.0

### Major Changes

- 7ab9745: Version 9.0.0

  - feat(node): remove node 16, add node 18 (#2092) (c9acdaa4a9906d4019d9381129d66235f3139198)
  - feat(biome): add biome (#2113) (50e9ec46c11c218453de743bed2defa9a83ace7b)
  - fix(yui): fixing yui tests (dd8629712c03b0ac1fe2b94acbb95bc896f8f22f)
  - bump dependencies

### Patch Changes

- Updated dependencies [7ab9745]
  - @node-minify/utils@9.0.0
