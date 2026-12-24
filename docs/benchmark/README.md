# Docs benchmark

Measures the sizes and times shown on the docs home page and compressor pages.

It runs the **published** `@node-minify/*` packages with their default options, so the numbers match what people install. That is why this folder has its own `package.json` and lockfile, and is not part of the workspace.

## Update the numbers after a release

You need Node.js 22.18 or later, on macOS or Linux. Windows doesn't report how busy the machine is.

1. Set every `@node-minify/*` version in `package.json` to the new release.
2. Install and run, with nothing else running on the machine:

    ```bash
    cd docs/benchmark
    bun install
    bun run bench
    ```

3. Commit `docs/src/data/benchmark.json` with `package.json` and `bun.lock`.

The run stops without saving if the machine is busy. Pass `--allow-busy` to save anyway: the site then says the times are provisional.

## How it measures

- Each compressor goes through one warm-up round, then 7 counted rounds. The time is the median. Change the count with `--rounds`.
- Compressors take turns inside each round, in a random order.
- The time covers the whole `minify()` call, including reading and writing the file.
- Gzip sizes use level 9.
- Every output is checked against its source, and a broken one stops the run:
    - JavaScript: both are run and must return the same result.
    - CSS: every class must set the same kinds of properties.
    - HTML: the text, links and classes must match.
    - JSON: the data must match.
    - Images: both are drawn and must look the same.

`imagemin` and `no-compress` are not measured.
