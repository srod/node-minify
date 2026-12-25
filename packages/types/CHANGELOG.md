# @node-minify/types

## 11.1.3

## 11.1.2

## 11.1.1

## 11.1.0

### Minor Changes

- 40b0a9e: Every export that v12 removes is now marked `@deprecated`, and editors show it struck through. All of them keep working exactly as in 11.0.x through v11, and none of them emits a new deprecation warning at runtime.

  | Package              | Deprecated export                                                                  | Use instead                                                                                                                                                                          |
  | -------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `@node-minify/utils` | `readFile` (every overload)                                                        | `readFileAsync`                                                                                                                                                                      |
  | `@node-minify/utils` | `writeFile`                                                                        | `writeFileAsync`                                                                                                                                                                     |
  | `@node-minify/utils` | `getContentFromFiles`                                                              | `getContentFromFilesAsync`                                                                                                                                                           |
  | `@node-minify/utils` | `isValidFile`                                                                      | `isValidFileAsync`                                                                                                                                                                   |
  | `@node-minify/utils` | `deleteFile`                                                                       | `fs.promises.unlink`                                                                                                                                                                 |
  | `@node-minify/utils` | `getSourceMapBoolean`                                                              | `extractSourceMapOption`                                                                                                                                                             |
  | `@node-minify/utils` | `tryResolveBuiltIn`, `tryResolveNpmPackage`, `tryResolveLocalFile`                 | `resolveCompressor`                                                                                                                                                                  |
  | `@node-minify/utils` | `getKnownExportName`                                                               | `getCompressorEntry(name)?.exportName`, with the canonical name: `getCompressorEntry` does not resolve aliases, so `"gcc"` returns `undefined` and needs `"google-closure-compiler"` |
  | `@node-minify/utils` | `isLocalPath`                                                                      | none (`resolveCompressor` accepts local paths)                                                                                                                                       |
  | `@node-minify/utils` | `validateMinifyResult`                                                             | none (`run` already validates every compressor's result)                                                                                                                             |
  | `@node-minify/utils` | `buildArgs`, `toBuildArgsOptions`, `BuildArgsOptions`                              | none                                                                                                                                                                                 |
  | `@node-minify/utils` | `warnDeprecation`, `resetDeprecationWarnings`                                      | none                                                                                                                                                                                 |
  | `@node-minify/utils` | `WildcardOptions` (the type of the object form of the `wildcards` second argument) | none (pass the public folder as a string)                                                                                                                                            |
  | `@node-minify/utils` | `WildcardOptions.publicFolder`                                                     | pass the public folder as a string: `wildcards(input, publicFolder)`                                                                                                                 |
  | `@node-minify/utils` | `WildcardOptions.ignore`                                                           | none                                                                                                                                                                                 |
  | `@node-minify/types` | `ImageFormat`                                                                      | none                                                                                                                                                                                 |
  | `@node-minify/types` | `Settings.option` (the CLI's raw `-O` string)                                      | `options` (v12 moves the field to the CLI's own type)                                                                                                                                |

  `wildcards` itself is not deprecated, only its object form. These exports are removed in v12.

## 11.0.2

## 11.0.1

### Patch Changes

- f8f121e: - `@node-minify/core`, `@node-minify/types`: Stop supplying a hidden 1 MB default `buffer` in `setup()`, allowing Google Closure Compiler to use its own 100 MB per-stream limit unless a caller specifies `buffer` (custom compressors reading `settings.buffer` must now handle `undefined`).
  - `@node-minify/sharp`: Await `converter.toBuffer()` inside `try` so async encoding failures report the target format (`Sharp conversion to <format> failed: …`) in both single-format and multi-format runs.
  - `@node-minify/cli`: Remove duplicate `Compression failed:` error wrapping in `compress()` so failed CLI runs print the prefix once.
  - `@node-minify/benchmark`: Write temporary benchmark outputs to an isolated `os.tmpdir()` directory removed in `finally` instead of next to the input file.
  - `@node-minify/benchmark`, `@node-minify/cli`: Honor `output` / `-o` and `format` / `-f` by writing the formatted benchmark report to disk (creating parent directories and stripping ANSI escape codes) instead of printing to stdout, and enable Commander positional options so `-c`, `-o`, and `-t` reach the `benchmark` subcommand. Root-only flags such as `-s`, `-O` or `-i` placed after `benchmark` had no effect on it and are now rejected as unknown options.

## 11.0.0

## 10.5.0

## 10.4.0

### Minor Changes

- 2e64877: feat: add `allowEmptyOutput` option to skip writing empty output files

  When minifiers produce empty output (e.g., CSS files with only comments), the new `allowEmptyOutput` option allows gracefully skipping the file write instead of throwing a validation error. Also adds `--allow-empty-output` CLI flag.

## 10.3.0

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

## 10.1.1

### Patch Changes

- eb785b0: Fix npm install error caused by unresolved workspace:\* references in published packages

## 10.1.0

## 10.0.2

### Patch Changes

- 156a53d: test: verify OIDC publishing with fixed workflow config

## 10.0.1

### Patch Changes

- d722b73: test: verify OIDC publishing with fixed workflow config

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

## 10.0.0-next.0

### Major Changes

- 4406c0c: Bump version 10.0.0 next

## 9.0.0

### Major Changes

- 7ab9745: Version 9.0.0

  - feat(node): remove node 16, add node 18 (#2092) (c9acdaa4a9906d4019d9381129d66235f3139198)
  - feat(biome): add biome (#2113) (50e9ec46c11c218453de743bed2defa9a83ace7b)
  - fix(yui): fixing yui tests (dd8629712c03b0ac1fe2b94acbb95bc896f8f22f)
  - bump dependencies
