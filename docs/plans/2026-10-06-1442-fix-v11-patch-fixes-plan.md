---
title: v11.0.1 Patch Fixes - Plan
type: fix
date: 2026-10-06
topic: v11-patch-fixes
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# v11.0.1 Patch Fixes - Plan

## Goal Capsule

- **Objective:** v11 users get correct results from Google Closure Compiler on large bundles, from `node-minify benchmark`, from CLI error messages and from sharp failures, in a patch release that changes no public API. A failed npm publish shows up as a failed CI run.
- **Means:** fix each defect in the layer that owns it, with one regression test per package or publish-script fix (KTD1 to KTD6, KTD10). The guard script and the docs build check the CI and docs changes (KTD7 to KTD9).
- **Product authority:** The 2026-10-06 audit and brainstorm session, plus the post-release ops list in `docs/plans/2026-06-22-v12-backlog.md`. The v11.1.0 and v12.0.0 plans are separate work and not active scope here.
- **Authority order:** Product Contract requirements win on behavior, KTDs win on mechanism, units follow both. `AGENTS.md` binds code style.
- **Execution profile:** Standard depth, eight units. Units are independent except that U5 follows U4 (same package) and U8 comes last. One agent working serially is enough.
- **Stop conditions:**
  - A fix turns out to need a public export or signature change. Stop: that belongs to v11.1.0.
  - After U1, GCC still fails near 1 MB with no caller `buffer`. Stop and report, because KTD1's premise is wrong.
  - A step would push, merge to `main`, publish, tag or run `npm deprecate`. Stop and ask.
- **Who finishes and ships:** the executor implements and commits on a local branch off `develop`. The maintainer pushes, merges to `main` (which runs `.github/workflows/publish.yml`), and runs the R9 `npm deprecate`.
- **Open blockers:** None.

---

## Product Contract

### Summary

Ship 11.0.1 with fixes for five verified defects and no public API change. Repo-side fixes ride along: the publish script fails loudly, Action CI runs on a supported Node version, docs match the compressor registry, `@node-minify/run` is deprecated on npm, and the root `Migrate.md` stops being a second, stale migration source. Each code fix lands with a regression test in the layer that owns it, and the publish script gets the repo's first `scripts/` test.

### Problem Frame

Each defect below was reproduced or read in the code on 2026-10-06.

Core gives every `Settings` object a hidden `buffer: 1000 * 1024` default. Google Closure Compiler (GCC) reads `settings.buffer` as its output cap, so its own 100 MB default never applies. Any GCC output above about 1 MB fails with "stdout maxBuffer exceeded", although the GCC package documents a much larger limit.

`docs/src/content/docs/benchmark.md` documents `node-minify benchmark src/app.js -f json -o results.json`. The CLI accepts `-o` and then writes nothing. The benchmark also writes its temporary outputs next to the input file (`<input>.<compressor>.<id>.tmp`), so it fails in read-only source trees and can leave files behind in the user's project.

A failed CLI run prints `Error: Compression failed: Compression failed: …`, because two layers add the same prefix. The sharp compressor returns its encode promise from inside a `try` block without awaiting it, so encode failures skip the error message that names the target format.

The release pipeline has one defect that matters for this release. `scripts/publish.ts` logs `npm publish` and tag failures as "may already exist" and still exits 0. A broken 11.0.1 publish would look green.

### Key Decisions

- KD1. **The audit follow-ups ship as three releases; this plan is the patch.** (session-settled: user-approved — chosen over four plans that split the minor in two, and over two plans that merge the patch with the minor: each release can ship on its own and keeps its own semver promise.)
- KD2. **Core stops supplying a default `buffer`, rather than GCC working around it.** Only GCC reads `settings.buffer` in this repo, so dropping the default is treated as a patch fix. A custom compressor that read the default will now see no value. Governs R1, R2.
- KD3. **Benchmark timings keep today's meaning.** Temporary output moves out of the input's directory, and timings still include writing the output file. Measuring in memory is a separate change. Governs R6.
- KD4. **The publish-script fix lands before 11.0.1 is published**, so this release's own publish is the first one CI can report truthfully. Governs R7.

### Requirements

**Compressor behavior**

- R1. When GCC runs without a caller-supplied `buffer`, through `minify()`, the CLI, the Action or the benchmark, output up to GCC's own 100 MB per-stream limit succeeds. A caller-supplied `buffer` still applies, and `0` still disables the limit.
- R2. Core passes no default `buffer` to compressors, and the `Settings.buffer` documentation no longer promises a 1 MB default.
- R3. When sharp fails to encode an image, the user sees the error naming the target format (`Sharp conversion to <format> failed: …`), in both single-format and multi-format runs.

**CLI**

- R4. A failed CLI compression prints the `Compression failed:` prefix exactly once.

**Benchmark**

- R5. `node-minify benchmark <input> -o <file>` writes the report, in the format selected with `-f`, to `<file>` instead of printing it, matching `docs/src/content/docs/benchmark.md`.
- R6. A benchmark run creates no files in the input's directory and leaves no temporary files behind, whether it succeeds or fails.
- R12. The programmatic `benchmark()` writes its report to `output`, in `format`, when `output` is set, so the documented API options behave like the CLI flags.

**Release pipeline and repository (no package release needed)**

- R7. `scripts/publish.ts` exits non-zero when an `npm publish` or tag creation fails for any reason other than the version or tag already existing. Re-running a publish that already succeeded still exits 0.
- R8. `.github/workflows/test-action.yml` installs and runs compressors on a Node version the packages support (≥22).
- R9. `@node-minify/run` is deprecated on npm, with the message recorded in the v12 backlog's post-release ops list.
- R10. Docs that disagree with the compressor registry are corrected: the compressor table in `AGENTS.md`, and the `release-action.yml` comment claiming the Action bundles esbuild, oxc, swc and terser.
- R11. The root `Migrate.md` (v9 → v10 guide) is no longer a separate migration source, and its v9 → v10 guidance stays reachable from the docs site next to the v11 guide.

### Acceptance Examples

- AE1. **Covers R1, R2.** Given an input whose GCC output is about 3 MB and no `buffer` option, when it is minified with GCC through `minify()` or the CLI, then it succeeds. Today it fails with "stdout maxBuffer exceeded". Given the same input with `buffer: 1024`, the maxBuffer error still occurs.
- AE2. **Covers R4.** Given `node-minify -c terser -i missing.js -o out.js`, when the input does not exist, then the error reads `Compression failed: Failed to read file missing.js: ENOENT…`, with one prefix.
- AE3. **Covers R5.** Given `node-minify benchmark src/app.js -f markdown -o BENCHMARK.md`, when the run finishes, then `BENCHMARK.md` contains the markdown report.
- AE4. **Covers R6.** Given an input file in a read-only directory, when the benchmark runs, then it completes and the directory's contents are unchanged.
- AE5. **Covers R7.** Given a re-run where every package version is already on npm, when the publish script runs, then it exits 0. Given an authentication failure on one package, it exits non-zero.
- AE6. **Covers R5, R12.** Given `node-minify benchmark src/app.js -o reports/bench.txt` with the default console format and no `reports/` folder, when the run finishes, then `reports/bench.txt` holds the console report without terminal color codes, and nothing is printed to stdout.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan covers the v11.0.1 patch only. The breakdown below is the current understanding from the 2026-10-06 session, not a committed roadmap.

- v11.0.1 patch (this plan): bug fixes and repo hygiene, no API change.
  - Enables v11.1.0 minor cleanup (`docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md`): the reliable publish script (R7) is in place before the next release.
  - Can proceed independently of v12.0.0 (`docs/plans/2026-10-06-1442-feat-v12-major-release-plan.md`), which ships after 2027-04-30.

### Scope Boundaries

- No export, signature, default-compressor or compressor-tier changes. Those belong to v11.1.0 and v12.0.0. The one changed default is `buffer` (KD2).
- No in-memory benchmark measurement (KD3), and no other benchmark refactors beyond R5, R6 and R12.
- No dependency upgrades beyond what a fix needs. Renovate's pending majors stay unapproved here.
- No change to the GitHub Action's inputs or outputs.

**Considered and not built**

- Cleaning up benchmark temp folders on Ctrl-C. After U4 the leftovers sit in the OS temp folder, not the user's project. Add a signal handler if users report leftovers.
- Rejecting negative or `NaN` `buffer` values. They disable the cap today, and a patch should not start rejecting input that works; the docs state it instead. Revisit if a bug report shows an accidental `NaN` removing the cap.
- Keeping partial results when one sharp format fails in a multi-format run. The run stays fail-fast. Revisit on a request for partial output.
- Retrying failed npm publishes inside the script. Re-running the workflow does that once R7 makes the failure visible.

#### Deferred to Follow-Up Work

- `tests/integration/*.test.ts` is not collected by `bun run test`: the root `vitest.config.ts` lists only `packages/*` projects, and package configs use the default include. Those suites never run in CI.
- `scripts/` sits outside `bun run typecheck`, which filters workspace packages only.

### Dependencies / Assumptions

- All `@node-minify/*` packages bump together (`.changeset/config.json` has one `fixed` group), so 11.0.1 publishes every package. Package-facing fixes carry a patch changeset.
- R9 is a manual npm command that a maintainer runs. It is not a code change.

### Sources / Research

- Grounding and verification for this session: GCC buffer (`packages/core/src/setup.ts:16-19`, `packages/google-closure-compiler/src/index.ts:41-44,60`), doubled prefix (`packages/cli/src/compress.ts:69-71`, `packages/cli/src/index.ts:111-113`), benchmark temp naming (`packages/benchmark/src/runner.ts:309-326`), sharp (`packages/sharp/src/index.ts:61,97-101`), publish script (`scripts/publish.ts:146-151,163-167`).
- `docs/plans/2026-06-22-v12-backlog.md`: post-release ops (R7, R9) and item 6 (R11).
- Node supports `fs.mkdtemp` / `os.tmpdir()` for out-of-tree temporary output.

---

## Planning Contract

Product Contract preservation: changed. R5 now says the file replaces stdout, which answers the question the brainstorm deferred to planning. R12 and AE6 are added: `benchmark()` honors its documented `output` and `format`, and file output has no color codes and gets its parent folder. The user confirmed both on 2026-10-06. The two deferred questions are resolved in KTD3 and KTD7 and removed from Outstanding Questions. R10's `release-action.yml` clause was re-checked against the built Action (KTD9).

### Key Technical Decisions

- KTD1. **Remove `buffer` from core's `defaultSettings` and leave GCC unchanged.** `runCompiler` in `packages/google-closure-compiler/src/index.ts` declares `maxBuffer = DEFAULT_MAX_BUFFER` (100 MB), and a default parameter applies when `settings?.buffer` is `undefined`. Its `maxBuffer > 0` guards already make `0`, or any non-positive value, disable the cap. That behavior gets documented, not validated. Instantiates KD2. Governs R1, R2.
- KTD2. **The CLI's `run()` keeps the `Compression failed:` prefix, and `compress()` stops wrapping errors.** (session-settled: user-approved — chosen over keeping `compress()`'s prefix and deleting `run()`'s: errors thrown before compression starts, such as invalid `-O` JSON, a removed compressor or a resolver failure, would lose the prefix.) `compress()` is not exported from `packages/cli/src/index.ts`, so its message change stays internal. Governs R4.
- KTD3. **`benchmark()` owns file output.** When `output` is set, it renders the `format` report (default `console`), creates the parent folder, and writes the file. Console output passes through `util.stripVTControlCharacters` first. The CLI prints the report only when `-o` is absent. `BenchmarkOptions.output` and `format` are documented options that do nothing today, and a single writer keeps the CLI and the API identical. Folder creation mirrors `createDirectory` in `packages/core/src/compress.ts`. The Action calls `benchmark()` without `output` (`packages/action/src/benchmark.ts`), so it is unaffected. Governs R5, R12.
- KTD4. **Each `benchmarkCompressor` run gets its own `fs.mkdtemp` folder under `os.tmpdir()`, removed recursively in a `finally`.** Temp file names inside it keep the input basename and the `.tmp` suffix, because `packages/benchmark/__tests__/coverage.test.ts` mocks `statSync` for paths ending in `.tmp`. Removing the whole folder also removes the partial output of a failed iteration. Today's per-file list misses that output, because the timed path is pushed only after `runIterations` succeeds. Timing still includes writing the output (KD3). Governs R6.
- KTD5. **A failed `npm publish` counts as "already published" only when `npm view <name>@<version> version` then succeeds.** Otherwise it is a failure. After the loop, any failure skips `changeset tag` and exits 1. With no failures, `changeset tag` runs and any error from it is fatal.
  - `execSync(..., { stdio: "inherit" })` keeps npm's error text out of the caught error, so the registry is the only reliable signal.
  - `npm view` exits 1 with `E404` for an unpublished version (checked 2026-10-06 against `@node-minify/core@99.0.0`).
  - The `tag()` function in `@changesets/cli` already skips existing tags, so a tag error is real.
  - Reuse the `npm view` check in `scripts/check-published.ts` by moving `checkPublished` into a module both scripts import. Importing either script today runs its `main()`.
  - Skipping tags on failure means a re-run publishes the missing packages and then tags everything.
  - Governs R7.
- KTD6. **AE1 is proven by two cheap tests instead of a real 3 MB compile.** A core test shows that a compressor receives no `buffer` unless the caller sets one. A GCC test feeds 3 MB through the existing mocked child process with no `buffer` and expects success. (session-settled: user-approved — chosen over a real ~3 MB GCC compile in CI: it would add a slow, Java- or native-binary-dependent run to every CI leg.) Governs R1, R2.
- KTD7. **The v9 → v10 guide moves to `docs/src/content/docs/guides/v10-migration.md`, titled "Upgrading to v10".** It is listed in the `docs/src/consts.ts` Guides entry after "Upgrading to v11", and the root `Migrate.md` is deleted. The guard exclusion `--exclude="Migrate.md"` in `scripts/ci-guard-removed-compressors.sh` becomes `--exclude="v10-migration*"`, mirroring `v11-migration*`. That exclusion is the only reference to `Migrate.md` today, and `docs/src/content.config.ts` picks up any page under the content tree. Governs R11.
- KTD8. **`test-action.yml` sets `node-version: "24"` in all five setup steps**, matching `runs.using: node24` in `action.yml`. Governs R8.
- KTD9. **The compressor registry is authoritative for `AGENTS.md`, and the release comment names what is actually bundled.** The `AGENTS.md` compressor table is rewritten from the tiers in `packages/utils/src/compressor-registry.ts`. The `release-action.yml` comment says the Action bundles benchmark, core and utils and loads compressors at runtime. The built `packages/action/dist/index.js` mentions `@node-minify/esbuild`, `oxc`, `swc` and `terser` only as registry strings, and loads them through ``import(`@node-minify/${A}`)``. The flow analysis read the comment as accurate because `packages/action/package.json` lists those packages, but listing is not bundling. Governs R10.
- KTD10. **The publish-script test is the first under `scripts/`.** A `scripts` Vitest project joins the root `vitest.config.ts`. The test stubs the npm and changeset commands rather than spawning them, never rewrites real `package.json` files, and must pass on the Windows CI leg. Governs R7.

### High-Level Technical Design

Publish outcome (KTD5):

```mermaid
flowchart TB
  A[For each public package] --> B[npm publish]
  B -->|ok| N[Next package]
  B -->|fails| C{npm view name@version succeeds?}
  C -->|yes| N
  C -->|no| F[Record failure]
  F --> N
  N --> D{Any failure?}
  D -->|yes| X[Skip changeset tag, print failures, exit 1]
  D -->|no| T[changeset tag]
  T -->|ok| OK[exit 0]
  T -->|fails| X2[exit 1]
```

Benchmark temp folder and report output (KTD3, KTD4):

```mermaid
flowchart TB
  S[benchmark options] --> L[For each file and compressor]
  L --> M[mkdtemp under os.tmpdir]
  M --> W[Warmup and timed runs write .tmp files inside it]
  W --> R[Metrics or error metrics]
  R --> Z[finally: remove the folder]
  Z --> L
  L -->|done| O{output set?}
  O -->|no| P[Return results, CLI prints report]
  O -->|yes| Q{format console?}
  Q -->|yes| U[Strip color codes]
  Q -->|no| V[Report as rendered]
  U --> K[mkdir parent, write file, CLI prints nothing]
  V --> K
```

### Risks

- A custom compressor that reads `settings.buffer` now gets `undefined` (KD2). The changeset says so, so users can pin.
- A registry outage during publish now fails the run instead of passing silently. Re-running the workflow fixes it.
- When any package fails to publish, tags are skipped, so `published` stays false in `publish.yml` and the `release-action.yml` dispatch waits for the successful re-run.
- The `test-action.yml` change can only be checked on GitHub after a push.

---

## Implementation Units

### U1. Stop core supplying a default buffer

- **Goal:** GCC uses its own 100 MB limit unless the caller sets `buffer`.
- **Requirements:** R1, R2 (KD2, KTD1, KTD6).
- **Dependencies:** none.
- **Files:** `packages/core/src/setup.ts`, `packages/types/src/types.d.ts`, `docs/src/content/docs/options.md`, `packages/core/__tests__/setup.test.ts`, `packages/google-closure-compiler/__tests__/runner-edge-cases.test.ts`.
- **Approach:**
  1. Delete `buffer` from `defaultSettings`.
  2. Rewrite the `Settings.buffer` JSDoc. It caps how much output a child-process compressor may produce. When omitted, the compressor's own limit applies (100 MB for GCC). `0` or less disables the cap. Drop `@default 1024000`.
  3. Give the `buffer` paragraph in `docs/src/content/docs/options.md` the same meaning, and change its example so it no longer implies a 1 MB default.
- **Patterns to follow:** the `mock.onRun` fake child process in `packages/google-closure-compiler/__tests__/runner-edge-cases.test.ts`, and the `setup()` calls in `packages/core/__tests__/setup.test.ts`.
- **Test scenarios:**
  - Covers AE1. `setup()` with no `buffer` returns settings where `buffer` is `undefined`.
  - `setup()` with `buffer: 1024` keeps 1024.
  - Covers AE1. `gcc()` with settings that have no `buffer`, while the mocked child emits 3 MB of stdout and exits 0, resolves with that output.
  - Covers AE1. The same 3 MB with `buffer: 1024` rejects with "stdout maxBuffer exceeded".
  - The same 3 MB with `buffer: 0` resolves.
- **Verification:** the tests pass, and no `1000 * 1024` or `1024000` default remains outside `docs/plans/`.

### U2. Await sharp encoding

- **Goal:** sharp encode failures carry the message that names the target format.
- **Requirements:** R3.
- **Dependencies:** none.
- **Files:** `packages/sharp/src/index.ts`, `packages/sharp/__tests__/sharp.test.ts`.
- **Approach:** await `converter.toBuffer()` inside the `try` in `convertImage`. Single-format and multi-format runs both go through `convertImage`, so this one change covers both. Non-Error values keep passing through unchanged, as the existing "should rethrow non-Error exceptions" test expects.
- **Patterns to follow:** the `mockSharp.mockImplementationOnce` mocks with the sanctioned `@ts-expect-error mock is narrower…` comment in `packages/sharp/__tests__/sharp.test.ts`.
- **Test scenarios:**
  - A `toBuffer` mock rejecting with `Error("encode failed")` and `format: "webp"` rejects with "Sharp conversion to webp failed: encode failed".
  - `formats: ["webp", "avif"]` where only the avif `toBuffer` rejects: the run rejects with a message naming avif.
- **Verification:** the new rejection tests fail before the change and pass after it.

### U3. One CLI error prefix

- **Goal:** every failed CLI compression prints `Compression failed:` once.
- **Requirements:** R4 (KTD2).
- **Dependencies:** none.
- **Files:** `packages/cli/src/compress.ts`, `packages/cli/__tests__/cli.test.ts`.
- **Approach:** remove the `try`/`catch` wrapper in `compress()` so errors reach `run()` unchanged. Keep the JSDoc and correct anything in it about thrown messages.
- **Test scenarios:**
  - The existing "should throw if minify fails" test now expects `compress()` to reject with exactly "Minify failed".
  - Covers AE2. `run()` with a missing input file rejects with a message that starts with `Compression failed: Failed to read file` and contains `Compression failed:` once.
  - `run()` with invalid `option` JSON rejects with one leading `Compression failed:`.
  - `run()` with compressor `babel-minify` rejects with `Compression failed: Compressor 'babel-minify' was removed in v11…`, with the prefix once.
- **Verification:** the CLI tests pass, and the built CLI run on a missing input prints one prefix.

### U4. Benchmark temp output outside the input folder

- **Goal:** benchmarking writes nothing next to the input and leaves no temp files behind.
- **Requirements:** R6 (KD3, KTD4).
- **Dependencies:** none.
- **Files:** `packages/benchmark/src/runner.ts`, `packages/benchmark/__tests__/runner-edge-cases.test.ts`.
- **Approach:**
  1. In `benchmarkCompressor`, after the compressor loads, create the temp folder and build the warmup and timed paths inside it from the input's basename.
  2. Remove the folder in a `finally` so success, failure and error metrics all clean up.
  3. Delete per-file cleanup that becomes dead (`cleanupTempFiles`, the `tempFiles` list). Keep the `collected` parameter of `runWarmup`, which `runner-warmup.test.ts` uses.
- **Patterns to follow:** `fs.mkdtemp(path.join(os.tmpdir(), …))` with `fs.rm(..., { recursive: true, force: true })` in `tests/integration/helpers.ts`, and the `@node-minify/core` mock in `packages/benchmark/__tests__/runner-warmup.test.ts`.
- **Test scenarios:**
  - Covers AE4. Copy a fixture into a fresh input folder, made read-only with `chmod` on POSIX (the chmod step is skipped on win32). Run `runBenchmark` with one compressor and `iterations: 2`. The result succeeds and the folder listing is unchanged.
  - A mocked `minify` that succeeds on the first iteration and throws on the second returns error metrics. The input folder is unchanged, and the temp folder created for the run (path captured by spying on `mkdtemp`) no longer exists.
  - After a successful run, the temp folder created for it no longer exists.
- **Verification:** the benchmark tests pass. A manual run on a fixture leaves the input folder unchanged and no `node-minify` temp folder in the OS temp folder.

### U5. Benchmark writes its report to `-o`

- **Goal:** `-o` and `output` write the report file, as documented.
- **Requirements:** R5, R12 (KTD3).
- **Dependencies:** U4.
- **Files:** `packages/benchmark/src/index.ts`, `packages/benchmark/src/types.ts`, `packages/cli/src/bin/cli.ts`, `docs/src/content/docs/benchmark.md`, `packages/benchmark/__tests__/benchmark.test.ts`, `packages/cli/__tests__/cli-benchmark-bin.test.ts`.
- **Approach:**
  1. `benchmark()` writes the `getReporter(format)` output once `runBenchmark` returns and `output` is set.
  2. Update the JSDoc on `BenchmarkOptions.output` and `format` to describe the written file.
  3. The CLI action prints the report only when `options.output` is absent. Spinner and exit codes stay as they are.
  4. Add one sentence to the "Save to File" section of `docs/src/content/docs/benchmark.md`: the report goes to the file instead of stdout, and console format is written without colors.
- **Test scenarios:**
  - Covers AE3. `benchmark()` with `compressors: ["terser"]`, `format: "markdown"` and `output` in a temp folder writes a file containing the markdown report.
  - `format: "json"` with `output` writes a file that parses as JSON with `files` and `summary`.
  - Covers AE6. Default format with `output` under a missing subfolder creates the folder, and the file holds the report text with no `\u001b[` sequences.
  - With no `output`, no file is written and the returned results are unchanged.
  - An `output` path that is an existing directory makes `benchmark()` reject.
  - Covers AE3. Running the CLI source with `benchmark <fixture> -c terser -f json -o <tmp>/r.json` exits 0 with empty stdout, and `r.json` is valid JSON.
- **Verification:** the benchmark and CLI tests pass, and the docs commands in "Save to File" produce their files.

### U6. Publish script reports real failures

- **Goal:** a broken publish fails the CI run, and a re-run of a finished publish still passes.
- **Requirements:** R7, AE5 (KD4, KTD5, KTD10).
- **Dependencies:** none.
- **Files:** `scripts/publish.ts`, `scripts/check-published.ts`, a new shared module under `scripts/` that holds `checkPublished`, `scripts/__tests__/publish.test.ts`, `scripts/vitest.config.ts`, `vitest.config.ts`.
- **Approach:**
  1. Move `checkPublished` into the shared module, and have `scripts/check-published.ts` import it.
  2. In `publish.ts`, classify each failed publish with that check and collect the failures. `package.json` is still restored in `finally`.
  3. After the loop, if anything failed, print the failed packages, skip `changeset tag` and exit 1. Otherwise run `changeset tag` with no swallowing `catch`.
  4. Guard `main()` so importing the script in a test does not run it, while `bun scripts/publish.ts` still does.
  5. Add the `scripts` Vitest project, and update the `main()` JSDoc that says failures "do not stop processing".
- **Execution note:** write the two AE5 tests first. They pin the behavior the rest of the unit changes.
- **Test scenarios:**
  - Covers AE5. Every publish throws and every version is on npm: the run succeeds and `changeset tag` runs.
  - Covers AE5. One package's publish throws and its version is not on npm: that package is reported, `changeset tag` does not run, and the exit is non-zero.
  - Every publish succeeds: `changeset tag` runs once and the run succeeds.
  - `changeset tag` throws: the exit is non-zero.
  - A publish fails and the following `npm view` also fails, for example on a network error: that package counts as a failure.
  - Each `package.json` ends up with its original content, after both successful and failed publishes.
- **Verification:** `bun run test scripts` passes on macOS, Linux and Windows. `bun scripts/check-published.ts` still prints its report.

### U7. CI and docs hygiene

- **Goal:** Action CI runs on a supported Node, the docs match the registry and the built Action, and the v9 → v10 guide lives on the docs site.
- **Requirements:** R8, R10, R11 (KTD7, KTD8, KTD9).
- **Dependencies:** none.
- **Files:** `.github/workflows/test-action.yml`, `AGENTS.md`, `.github/workflows/release-action.yml`, `Migrate.md` (deleted), `docs/src/content/docs/guides/v10-migration.md` (new), `docs/src/consts.ts`, `scripts/ci-guard-removed-compressors.sh`.
- **Approach:**
  1. Change the five `node-version: "20"` values to `"24"`.
  2. Rebuild the `AGENTS.md` compressor table from today's registry tiers (recommended, supported, legacy), including `no-compress`, and keep the Removed line.
  3. Rewrite the `release-action.yml` build comment per KTD9.
  4. Move the guide. Use frontmatter `title` and `description` in the shape of `v11-migration.md`, drop the H1, and keep the body as it is. Add the nav entry, delete `Migrate.md`, and change the guard exclusion and any guard comment that names `Migrate.md`.
- **Test expectation:** none -- docs, workflow and guard-config changes, checked by the guard script and the docs build.
- **Verification:**
  - `bash scripts/ci-guard-removed-compressors.sh` passes with the moved guide in place.
  - `cd docs && bun run build` succeeds, and the build output includes the "Upgrading to v10" page.
  - `rg "Migrate.md"` matches only under `docs/plans/` and changelogs.
  - No `node-version: "20"` remains under `.github/`.

### U8. Patch changeset

- **Goal:** the release carries notes for every user-visible fix.
- **Requirements:** R1 to R6, R12.
- **Dependencies:** U1 to U5.
- **Files:** a new `.changeset/*.md`.
- **Approach:** add one changeset marking `patch` for `@node-minify/core`, `@node-minify/types`, `@node-minify/sharp`, `@node-minify/cli` and `@node-minify/benchmark`. The fixed group releases every package at 11.0.1. Write one body line per fix, in the shape of earlier changesets in git history. State that core no longer passes a default `buffer`, so a custom compressor reading `settings.buffer` must handle `undefined`.
- **Test expectation:** none -- release metadata.
- **Verification:** `bun run changeset status` lists the five packages at patch level.

---

## Verification Contract

| Gate | Command | Proves |
|---|---|---|
| Core and GCC | `bun run test packages/core packages/google-closure-compiler` | U1, AE1 |
| sharp | `bun run test packages/sharp` | U2 |
| CLI | `bun run test packages/cli` | U3, U5, AE2, AE3 |
| Benchmark | `bun run test packages/benchmark` | U4, U5, AE4, AE6 |
| Publish script | `bun run test scripts` | U6, AE5 |
| Removed-compressor guard | `bash scripts/ci-guard-removed-compressors.sh` | U7 |
| Type-suppression guard | `bash scripts/ci-guard-type-suppressions.sh` | new tests follow the `@ts-expect-error` rules |
| Docs site | `cd docs && bun run build` | U1, U5 and U7 docs edits |
| Full gate | `bun run ci` (build, check-exports, lint, typecheck, coverage) | no public export changes, everything green |

Do not count `tests/integration/*` as evidence. `bun run test` does not collect it (see Deferred to Follow-Up Work). `packages/cli/__tests__/cli-benchmark-bin.test.ts` runs the CLI source through `bun` and needs no build.

Checks only a maintainer can run, after a push: the `test-action.yml` jobs on GitHub, the first 11.0.1 `publish.yml` run, and R9.

---

## Definition of Done

- R1 to R8 and R10 to R12 hold, and every scenario in U1 to U6 tests the named behavior.
- Every gate in the Verification Contract passes locally.
- One patch changeset exists (U8).
- No public export or signature changed. `check-exports` passes, and `packages/cli/src/index.ts` exports the same names as before.
- No abandoned-attempt code is left. Helpers made dead by U4 and U6 are deleted, not left unused.
- The work is committed on a local branch off `develop`, after `bun run lint`. Nothing is pushed. The handoff names the maintainer actions still pending: push, merge to `main`, watching the 11.0.1 publish, and R9.

### Operational Notes

- R9, run by a maintainer at any time: `npm deprecate @node-minify/run "@node-minify/run was removed in v11. It was an internal Java/process-spawn helper with no public replacement; remove it from your dependencies."` Check it with `npm view @node-minify/run deprecated`.
- After the 11.0.1 publish, a red Publish run now means a real failure. Fix the cause, re-run the workflow, and confirm the versions with `bun scripts/check-published.ts`.
