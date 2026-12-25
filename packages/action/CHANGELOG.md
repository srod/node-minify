# @node-minify/action

## 11.1.3

### Patch Changes

- [`6150ce5`](https://github.com/srod/node-minify/commit/6150ce5ccddcd6f4ecd9c2688f3714285950d5f1): When the PR comment can't be posted because the token is read-only, the warning now names the permissions the job needs: `contents: read` and `pull-requests: write`. Other failures no longer blame a read-only token. The PR comment example in the README now includes these permissions.
- [`efc82bc`](https://github.com/srod/node-minify/commit/efc82bc22c57a8b006b0b4b1d9f8b2bde4f7a9c5): The READMEs now say that `uglify-js`, `csso` and `imagemin` are removed in v12 and name the replacement. The benchmark README installs the compressors it compares.
- Updated `@node-minify/*` dependencies to 11.1.3.

## 11.1.2

### Patch Changes

- [`49d1613`](https://github.com/srod/node-minify/commit/49d1613f3c50296f39d504703155a8942b916b1d): Fix the GitHub Action failing with `Could not resolve compressor 'terser'. Is it installed?` when the compressor is installed in your repository.

  A compressor package that can't be found next to node-minify itself is now also looked up from the working directory. This also lets a globally installed CLI use a compressor package installed in your project.

  When `@node-minify/terser` is missing but the `terser` package itself is installed, `terser` is now reported as not installed, where the raw package was loaded as a compressor before. The same goes for every built-in compressor.

- [`7b04959`](https://github.com/srod/node-minify/commit/7b049593467961ab7541c4becf088786265d3b72): Fix the GitHub Action failing with `ENOENT: no such file or directory` when `input` is a glob pattern such as `src/**/*.js`. The action now joins every matching file, in the order of their paths, into `output`, and `benchmark` measures the same content. If `output` matches the pattern too, it is left out.
- Updated `@node-minify/*` dependencies to 11.1.2.

## 11.1.1

### Patch Changes

- Updated `@node-minify/*` dependencies to 11.1.1.

## 11.1.0

### Patch Changes

- dd7d133: Internal cleanup, no change to behavior.

  - The explicit and auto modes share one per-file minify-and-measure step and one reporting sequence.
  - The Action uses `DEFAULT_IGNORES` from `@node-minify/utils` instead of its own copy.
  - `benchmark-compressors` is parsed with the same helper as the other comma-separated inputs.

- 9da123b: Removed compressors (such as `yui`) now fail the same way everywhere, including `resolveCompressor`, with one message naming the replacement. The benchmark now reports the resolver's actual error for a compressor it cannot load instead of "Compressor not found or not installed". `@node-minify/utils` also exports a `CompressorName` type, and `COMPRESSOR_REGISTRY` is now the single list of compressors, including the removed ones and their replacements: `resolveCompressor` (used by the CLI, the Action and the benchmark), the CLI's compressor list and `doctor` all read it.
- Updated dependencies [eb58f73]
- Updated dependencies [47f2880]
- Updated dependencies [40b0a9e]
- Updated dependencies [a701d3c]
- Updated dependencies [9da123b]
- Updated dependencies [8e88aec]
- Updated dependencies [8258abb]
- Updated dependencies [f80a2a3]
  - @node-minify/benchmark@11.1.0
  - @node-minify/core@11.1.0
  - @node-minify/utils@11.1.0
  - @node-minify/terser@11.1.0
  - @node-minify/esbuild@11.1.0
  - @node-minify/swc@11.1.0
  - @node-minify/oxc@11.1.0

## 11.0.2

### Patch Changes

- Updated dependencies [8903c65]
- Updated dependencies [ce1a1c2]
  - @node-minify/core@11.0.2
  - @node-minify/oxc@11.0.2
  - @node-minify/benchmark@11.0.2
  - @node-minify/esbuild@11.0.2
  - @node-minify/swc@11.0.2
  - @node-minify/terser@11.0.2
  - @node-minify/utils@11.0.2

## 11.0.1

### Patch Changes

- Updated dependencies [f8f121e]
  - @node-minify/core@11.0.1
  - @node-minify/benchmark@11.0.1
  - @node-minify/esbuild@11.0.1
  - @node-minify/oxc@11.0.1
  - @node-minify/swc@11.0.1
  - @node-minify/terser@11.0.1
  - @node-minify/utils@11.0.1

## 11.0.0

### Patch Changes

- Updated dependencies [1a1be73]
  - @node-minify/core@11.0.0
  - @node-minify/benchmark@11.0.0
  - @node-minify/esbuild@11.0.0
  - @node-minify/oxc@11.0.0
  - @node-minify/swc@11.0.0
  - @node-minify/terser@11.0.0
  - @node-minify/utils@11.0.0

## 10.5.0

### Minor Changes

- c21e335: feat: add zero-config auto mode for GitHub Action with smart file discovery

  Adds `auto: true` mode that automatically discovers and minifies files without explicit input/output configuration. Includes smart file type detection, default glob patterns for common source directories, and comprehensive ignore patterns. Also adds ignore patterns support to the wildcards utility function.

### Patch Changes

- 1acf60e: chore(deps): refresh workspace dependencies

  Update dependency ranges across the docs site, GitHub Action package, and published minifier wrappers.
  Align Bun pins used in CI with the repo package manager version and keep the docs CSS compatible with newer lint rules.

- Updated dependencies [43c11f7]
- Updated dependencies [33a56ab]
- Updated dependencies [1acf60e]
- Updated dependencies [1d5e3ee]
- Updated dependencies [c21e335]
  - @node-minify/core@10.5.0
  - @node-minify/utils@10.5.0
  - @node-minify/esbuild@10.5.0
  - @node-minify/swc@10.5.0
  - @node-minify/benchmark@10.5.0
  - @node-minify/oxc@10.5.0
  - @node-minify/terser@10.5.0

## 10.4.0

### Patch Changes

- 3d4d2d0: fix: improve gzip size stream handling in utils
  fix: ensure action build fails if type definitions copy fails
  docs: add documentation for action inputs and java-version migration
- Updated dependencies [2e64877]
- Updated dependencies [3d4d2d0]
- Updated dependencies [0a51025]
  - @node-minify/utils@10.4.0
  - @node-minify/benchmark@10.4.0
  - @node-minify/core@10.4.0
  - @node-minify/esbuild@10.4.0
  - @node-minify/oxc@10.4.0
  - @node-minify/swc@10.4.0
  - @node-minify/terser@10.4.0
