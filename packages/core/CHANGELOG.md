# @node-minify/core

## 11.1.3

### Patch Changes

- [`b4fd2a8`](https://github.com/srod/node-minify/commit/b4fd2a82c2b94e40d60b945403c74da465bad1c1): Allow inline compressor options in TypeScript when calling `minify()` with built-in compressors. Custom compressors continue to infer their own option types and reject incompatible options.
- [`2ef53af`](https://github.com/srod/node-minify/commit/2ef53af330ff90383dc56acf871014f0a303471c): The README examples now use `terser` instead of `uglify-js`, which is removed in v12.
- Updated `@node-minify/*` dependencies to 11.1.3.

## 11.1.2

### Patch Changes

- Updated `@node-minify/*` dependencies to 11.1.2.

## 11.1.1

### Patch Changes

- Updated `@node-minify/*` dependencies to 11.1.1.

## 11.1.0

### Patch Changes

- eb58f73: Internal cleanup, no change to output.

  - `benchmark` measures each gzip and brotli size once instead of twice. The reported sizes are unchanged.
  - `cli` prints the three compressor tiers in `--help` from one loop. The text is unchanged from before this cleanup.
  - `core` validates the entries of an array `input` once, in `setup`, instead of a second time before compressing.
  - `sharp` no longer caches the lazily imported `sharp` module itself, because Node already does.

- Updated dependencies [40b0a9e]
- Updated dependencies [a701d3c]
- Updated dependencies [9da123b]
- Updated dependencies [8e88aec]
- Updated dependencies [8258abb]
- Updated dependencies [f80a2a3]
  - @node-minify/utils@11.1.0

## 11.0.2

### Patch Changes

- 8903c65: Fail when no input file is left after glob expansion.

  `minify()` used to resolve with an empty string and write nothing when a wildcard input such as `src/**/*.js` matched nothing and the output used `$1`; with a plain output it failed with `No content provided`. Both cases now throw `No files matched input pattern: <pattern>`. An array where at least one entry matches keeps working, and unmatched globs in it are skipped as before. Explicit empty arrays and in-memory `content` are unaffected.

  - @node-minify/utils@11.0.2

## 11.0.1

### Patch Changes

- f8f121e: - `@node-minify/core`, `@node-minify/types`: Stop supplying a hidden 1 MB default `buffer` in `setup()`, allowing Google Closure Compiler to use its own 100 MB per-stream limit unless a caller specifies `buffer` (custom compressors reading `settings.buffer` must now handle `undefined`).
  - `@node-minify/sharp`: Await `converter.toBuffer()` inside `try` so async encoding failures report the target format (`Sharp conversion to <format> failed: …`) in both single-format and multi-format runs.
  - `@node-minify/cli`: Remove duplicate `Compression failed:` error wrapping in `compress()` so failed CLI runs print the prefix once.
  - `@node-minify/benchmark`: Write temporary benchmark outputs to an isolated `os.tmpdir()` directory removed in `finally` instead of next to the input file.
  - `@node-minify/benchmark`, `@node-minify/cli`: Honor `output` / `-o` and `format` / `-f` by writing the formatted benchmark report to disk (creating parent directories and stripping ANSI escape codes) instead of printing to stdout, and enable Commander positional options so `-c`, `-o`, and `-t` reach the `benchmark` subcommand. Root-only flags such as `-s`, `-O` or `-i` placed after `benchmark` had no effect on it and are now rejected as unknown options.
  - @node-minify/utils@11.0.1

## 11.0.0

### Major Changes

- 1a1be73: v11: cleanup major release.

  ### Breaking changes

  - **Minimum Node.js is now 22**: `engines.node` moved from `>=20.0.0` to `>=22.0.0` across all packages. Node 20 reached end-of-life on 2026-04-30 and is no longer covered by CI (the test matrix runs 22.x and 24.x). Upgrade to Node 22 or later.
  - **Removed 5 deprecated compressor packages**: `@node-minify/babel-minify`, `@node-minify/uglify-es`, `@node-minify/yui`, `@node-minify/sqwish`, `@node-minify/crass`. Use the recommended replacements (terser/oxc/swc/esbuild for JS, lightningcss/cssnano for CSS).
  - **Removed `@node-minify/run`**: internal Java/process-spawn helper, no longer used by any compressor.
  - **Removed deprecated type aliases** from `@node-minify/types`: `CompressorReturnType` (use `CompressorResult`) and `MinifyOptions` (use `Settings`).
  - **Google Closure Compiler now uses the `google-closure-compiler` npm API** instead of invoking the Java JAR through `@node-minify/run`. Same flags and output. Note: the npm package still bundles `google-closure-compiler-java`, so Java may still be invoked under the hood — this change removes node-minify's custom Java plumbing, not Java itself.

  ### New features

  - **Compressor support tiers**: shared status registry in `@node-minify/utils` (`recommended` / `supported` / `legacy` / `removed`), surfaced in CLI help and the GitHub Action.
  - **`node-minify doctor`**: read-only CLI command covering every v11 break. Scans `package.json`, source imports, `compressor:` values and workflow YAML for removed/legacy compressors, the removed `@node-minify/run` package, the removed `CompressorReturnType`/`MinifyOptions` type aliases, and `engines.node` ranges that still allow Node below 22. Exits non-zero on errors so it can gate CI.
  - **CLI and Action fail early** when a removed compressor is requested, pointing at the replacement.
  - **GCC runtime controls**: configurable `buffer` limit (kills the child process when stdout/stderr exceeds it) plus hardened process/timeout/error handling.

  ### Migration

  See the [v11 migration guide](https://github.com/srod/node-minify/blob/main/docs/src/content/docs/guides/v11-migration.md), or run `npx --package=@node-minify/cli -- node-minify doctor` in your project.

### Patch Changes

- @node-minify/utils@11.0.0

## 10.5.0

### Patch Changes

- 43c11f7: Fix empty in-memory content handling, benchmark CLI defaults, subprocess close handling, and multi-output routing regressions.
- 33a56ab: Fix multi-format image output path handling when using `$1`, including wildcard image inputs.
- 1d5e3ee: fix: normalize cross-platform path handling in core and utils

  Improves Windows/POSIX path compatibility for output directory resolution, wildcard handling, and public folder/minified path generation.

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

- 3c98739: feat: Add image compression support

  New packages:

  - `@node-minify/sharp`: Convert and compress images to WebP, AVIF, PNG, JPEG using sharp
  - `@node-minify/svgo`: Optimize SVG files using SVGO
  - `@node-minify/imagemin`: Compress PNG, JPEG, GIF images using imagemin

  Core changes:

  - Support for binary (Buffer) content in compressors
  - Multi-format output support (e.g., convert PNG to both WebP and AVIF)
  - New `buffer` and `outputs` fields in CompressorResult type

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

- c4fcf63: Fixing packages exports and mkdirp import
- Updated dependencies [c4fcf63]
  - @node-minify/utils@9.0.1

## 9.0.1

### Patch Changes

- ffe20b0: feat(glob): replace glob with fast-glob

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
