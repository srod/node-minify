<p align="center"><img src="https://raw.githubusercontent.com/srod/node-minify/main/static/node-minify.svg" width="348" alt="node-minify"></p>

<p align="center">A very light minifier Node.js module.</p>

<p align="center">
  <br>
  <a href="https://npmjs.org/package/@node-minify/core"><img src="https://img.shields.io/npm/v/@node-minify/core.svg" alt="npm version"></a>
  <a href="https://npmjs.org/package/@node-minify/core"><img src="https://img.shields.io/npm/dm/@node-minify/core.svg" alt="npm downloads"></a>
  <a href="https://github.com/srod/node-minify/actions"><img alt="Build Status" src="https://img.shields.io/endpoint.svg?url=https%3A%2F%2Factions-badge.atrox.dev%2Fsrod%2Fnode-minify%2Fbadge%3Fref%3Dmain&style=flat" /></a>
  <a href="https://codecov.io/gh/srod/node-minify"><img src="https://codecov.io/gh/srod/node-minify/branch/main/graph/badge.svg" alt="code coverage"></a>
</p>

# Features

It allows you to compress JavaScript, CSS, HTML, and image files.

**JavaScript:**

- [esbuild](https://node-minify.2clics.net/compressors/esbuild)
- [Google Closure Compiler](https://node-minify.2clics.net/compressors/gcc)
- [oxc](https://node-minify.2clics.net/compressors/oxc)
- [swc](https://node-minify.2clics.net/compressors/swc)
- [terser](https://node-minify.2clics.net/compressors/terser)
- [uglify-js](https://node-minify.2clics.net/compressors/uglify-js) - Removed in v12, use terser

**CSS:**

- [clean-css](https://node-minify.2clics.net/compressors/clean-css)
- [cssnano](https://node-minify.2clics.net/compressors/cssnano)
- [CSSO](https://node-minify.2clics.net/compressors/csso) - Removed in v12, use lightningcss or cssnano
- [esbuild](https://node-minify.2clics.net/compressors/esbuild)
- [lightningcss](https://node-minify.2clics.net/compressors/lightningcss)

**HTML:**

- [minify-html](https://node-minify.2clics.net/compressors/minify-html) - Rust-based, recommended
- [html-minifier](https://node-minify.2clics.net/compressors/html-minifier)

**JSON:**

- [jsonminify](https://node-minify.2clics.net/compressors/jsonminify)

**Image:**

- [sharp](https://node-minify.2clics.net/compressors/sharp) - WebP/AVIF conversion
- [svgo](https://node-minify.2clics.net/compressors/svgo) - SVG optimization
- [imagemin](https://node-minify.2clics.net/compressors/imagemin) - PNG/JPEG/GIF compression, removed in v12, use sharp

**Other:**

- [No compress](https://node-minify.2clics.net/options#concatenate-files)

**Command Line Interface:**

- [CLI](https://node-minify.2clics.net/cli)

**Benchmark:**

- [Benchmark](https://node-minify.2clics.net/benchmark) - Compare compressor performance

**Upgrading:**

- [v11 Migration Guide](https://node-minify.2clics.net/guides/v11-migration) - Run `npx --package=@node-minify/cli -- node-minify doctor` to scan your project

## Requirements

- **Node.js**: 22 or higher
- **Module System**: ESM only (`"type": "module"` in package.json)

## Installation

```bash
npm install @node-minify/core
# Or Yarn
yarn add @node-minify/core
# Or pnpm
pnpm add @node-minify/core
# Or Bun
bun add @node-minify/core
```

And install the compressor(s) you want:

### JavaScript Compressors

```bash
npm install @node-minify/terser        # Recommended - modern, fast, well-maintained
npm install @node-minify/esbuild       # Recommended - extremely fast, also handles CSS
npm install @node-minify/swc           # Recommended - Rust-based, very fast
npm install @node-minify/oxc           # Recommended - Rust-based, cutting-edge
npm install @node-minify/uglify-js     # Legacy - removed in v12, use terser
npm install @node-minify/google-closure-compiler  # Supported - advanced optimizations
```

### CSS Compressors

```bash
npm install @node-minify/lightningcss  # Recommended - Rust-based, fastest
npm install @node-minify/cssnano       # Recommended - PostCSS-based, customizable
npm install @node-minify/esbuild       # Recommended - also handles JS
npm install @node-minify/clean-css     # Supported - feature-rich, reliable
npm install @node-minify/csso          # Legacy - removed in v12, use lightningcss or cssnano
```

### HTML & Other

```bash
npm install @node-minify/minify-html   # Recommended - Rust-based, fastest
npm install @node-minify/html-minifier # Supported - feature-rich HTML minification
npm install @node-minify/jsonminify    # Supported - JSON minification
```

### Image Compressors

```bash
npm install @node-minify/sharp         # Recommended - WebP/AVIF conversion, high performance
npm install @node-minify/svgo          # Recommended - SVG optimization
npm install @node-minify/imagemin      # Legacy - removed in v12, use sharp (svgo for SVG)
```

## Quick Start

```js
import { minify } from '@node-minify/core';
import { gcc } from '@node-minify/google-closure-compiler';
import { terser } from '@node-minify/terser';

// Using Google Closure Compiler
const result = await minify({
  compressor: gcc,
  input: 'foo.js',
  output: 'bar.js'
});

// Using terser with wildcards
const min = await minify({
  compressor: terser,
  input: 'src/**/*.js',
  output: 'dist/bundle.js'
});

// Using Promise
minify({
  compressor: terser,
  input: 'src/**/*.js',
  output: 'dist/bundle.js'
}).then((min) => {
  console.log(min);
});
```

### In memory

```js
import { minify } from '@node-minify/core';
import { htmlMinifier } from '@node-minify/html-minifier';

const html = `
<!doctype html>
<html>
    <head>
        <meta charset="utf-8">
    </head>
</html>`;

const min = await minify({
  compressor: htmlMinifier,
  content: html
});
console.log(min);
```

[More examples](https://github.com/srod/node-minify/blob/main/examples/server.js)

## GitHub Action

Minify files in a workflow. Install the compressor packages you need at the root of your repository, then run the action:

```yaml
name: Minify
on: [push]

jobs:
  minify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-node@v6
        with:
          node-version: "22"

      - run: npm install @node-minify/terser

      - uses: srod/node-minify@v11
        with:
          input: "src/app.js"
          output: "dist/app.min.js"
          compressor: "terser"
```

The action writes the sizes to the job summary. It can also find your files by itself, comment on pull requests, compare compressors and fail the job when a file gets bigger. See the [GitHub Action documentation](https://node-minify.2clics.net/github-action) for every option.

## Documentation

Visit https://node-minify.2clics.net for full documentation.

## License

[MIT](LICENSE)
