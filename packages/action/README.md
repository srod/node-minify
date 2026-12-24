# @node-minify/action

GitHub Action for minifying JavaScript, CSS, and HTML files with detailed reporting.

## Features

- 📦 **Minification** - Compress JS, CSS, HTML files using 15+ compressors
- 📊 **Job Summary** - Detailed compression statistics in workflow UI
- 💬 **PR Comments** - Automatic size reports on pull requests
- ⚠️ **Annotations** - File-level warnings for low compression
- 🎯 **Thresholds** - Fail builds on size regressions
- 🏁 **Benchmark** - Compare compressor performance

## Usage

### Prerequisites

Compressor packages contain native dependencies that cannot be bundled into the action. You must install the compressor package you want to use at the root of your repository before running the action. The compressor packages need Node.js 22 or higher:

```yaml
- name: Setup Node.js
  uses: actions/setup-node@v6
  with:
    node-version: "22"

- name: Install compressor
  run: npm install @node-minify/terser

- name: Minify JavaScript
  uses: srod/node-minify@v11
  with:
    input: "src/app.js"
    output: "dist/app.min.js"
    compressor: "terser"
```

### Basic Minification

```yaml
- name: Minify JavaScript
  uses: srod/node-minify@v11
  with:
    input: "src/app.js"
    output: "dist/app.min.js"
    compressor: "terser"
```

### Zero-Config Mode (Auto Discovery)

Automatically discover and minify files with `auto: true`:

```yaml
- name: Install compressors
  # Add other compressors (html-minifier, jsonminify, svgo) if needed
  run: npm install @node-minify/terser @node-minify/lightningcss

- name: Minify all files
  uses: srod/node-minify@v11
  with:
    auto: 'true'
```

Scans `src/`, `app/`, `lib/`, `styles/` for JS/CSS/HTML/JSON/SVG files, applies appropriate compressors, and outputs to `dist/` with preserved structure.

See [full zero-config documentation](https://node-minify.2clics.net/github-action#zero-config-mode) for patterns, customization, and dry-run mode.

### With PR Comment

The job needs the `pull-requests: write` permission, because the default token of new repositories is read-only. Setting `permissions` removes every permission you don't list, so keep `contents: read` for the checkout:

```yaml
on: pull_request

jobs:
  minify:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-node@v6
        with:
          node-version: "22"

      - name: Install compressor
        run: npm install @node-minify/esbuild

      - name: Minify and Report
        uses: srod/node-minify@v11
        with:
          input: "src/app.js"
          output: "dist/app.min.js"
          compressor: "esbuild"
          type: "js"
          report-summary: true
          report-pr-comment: true
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

Pull requests from forks get a read-only token by default, so the action logs a warning there instead of posting the comment.

### With Thresholds

```yaml
- name: Minify with Quality Gates
  uses: srod/node-minify@v11
  with:
    input: "src/app.js"
    output: "dist/app.min.js"
    compressor: "terser"
    fail-on-increase: true
    min-reduction: 50
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `input` | File to minify, or a pattern with `*` whose files are joined into `output` (not for images) | Yes | - |
| `output` | Output file path (not a directory) | Yes | - |
| `compressor` | Compressor to use | No | `terser` |
| `type` | File type: js or css | No | - |
| `options` | Compressor options (JSON) | No | `{}` |
| `report-summary` | Add results to job summary | No | `true` |
| `report-pr-comment` | Post results as PR comment | No | `false` |
| `report-annotations` | Add file annotations | No | `false` |
| `fail-on-increase` | Fail if size increases | No | `false` |
| `min-reduction` | Minimum reduction % | No | `0` |
| `include-gzip` | Include gzip sizes | No | `true` |
| `github-token` | Token for PR comments, with the `pull-requests: write` permission | No | - |

### Available Compressors

**JavaScript:**
- `terser` (recommended)
- `esbuild` (fastest, requires `type: js`)
- `swc`
- `oxc`
- `uglify-js` (removed in v12, use `terser`)
- `google-closure-compiler` / `gcc` (requires Java)

**CSS:**
- `lightningcss` (recommended, CSS-only)
- `clean-css`
- `cssnano`
- `csso` (removed in v12, use `lightningcss` or `cssnano`)
- `esbuild` (requires `type: css`)

**HTML:**
- `html-minifier`
- `minify-html`

**JSON:**
- `jsonminify`

**Image:**
- `sharp` (WebP/AVIF conversion)
- `svgo` (SVG optimization)
- `imagemin` (PNG/JPEG/GIF, removed in v12, use `sharp`)

**Other:**
- `no-compress` (passthrough, concatenation only)

**Removed in v11 (fail early):**
- `babel-minify` → use `terser`
- `uglify-es` → use `terser`
- `yui` → use `terser` (JS) or `lightningcss` (CSS)
- `crass` → use `lightningcss` or `clean-css`
- `sqwish` → use `lightningcss` or `clean-css`

## Outputs

| Output | Description |
|--------|-------------|
| `original-size` | Original size in bytes |
| `minified-size` | Minified size in bytes |
| `reduction-percent` | Size reduction percentage |
| `gzip-size` | Gzipped size in bytes |
| `time-ms` | Compression time in ms |
| `report-json` | Full report as JSON |
| `benchmark-winner` | Best compressor from benchmark (if run) |
| `best-compression` | Compressor with best compression ratio (if benchmark run) |
| `best-speed` | Fastest compressor (if benchmark run) |
| `benchmark-json` | Full benchmark results as JSON string |

## License

MIT
