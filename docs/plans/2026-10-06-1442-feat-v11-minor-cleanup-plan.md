---
title: v11.1.0 Cleanup and Deprecations - Plan
type: feat
date: 2026-10-06
topic: v11-minor-cleanup
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# v11.1.0 Cleanup and Deprecations - Plan

## Goal Capsule

- **Objective:** v11 users see the same compressor names, error messages and tier warnings from the CLI, the GitHub Action and the API. They get a GIF path off imagemin and advance notice of everything v12 removes, and nothing breaks. Maintainers get one place to edit when a compressor is added, retired or renamed.
- **Product authority:** The 2026-10-06 audit and brainstorm session, which supersedes items 2 and 3 of `docs/plans/2026-06-22-v12-backlog.md`. The v11.0.1 and v12.0.0 plans are separate work and not active scope here.
- **Open blockers:** None.

---

## Product Contract

### Summary

Ship 11.1.0 as a minor release with no breaking change. One compressor list drives the CLI, the Action, the resolver and `doctor`. Compressor errors are wrapped the same way in one place, and the utils error classes are exported. sharp can output GIF. csso, imagemin and uglify-js are flagged as leaving in v12, and every export v12 deletes is marked `@deprecated`. Dead dependencies and duplicate internals are removed without visible change.

### Problem Frame

Compressor facts live in four separate lists: the registry, the resolver's export-name map, the CLI's `AVAILABLE_MINIFIER` and the Action's auto-mode map. Adding or retiring a compressor means editing all four, and the removed-compressor check is written twice with different messages. The CLI says "was removed in v11"; the Action says "has been removed from node-minify".

Error handling depends on the compressor. Eight compressors wrap failures as `<name> minification failed: …`. svgo and sharp use their own wording, and terser, esbuild, swc, lightningcss and uglify-js let the raw library error through. `FileOperationError` and `ValidationError` are thrown by utils but never exported, so callers cannot tell them apart, even though `packages/utils/AGENTS.md` shows importing them.

v12 will remove csso, imagemin, uglify-js and a set of utils exports with no callers (`docs/plans/2026-10-06-1442-feat-v12-major-release-plan.md`). Today nothing tells v11 users this is coming. imagemin is node-minify's only GIF compressor, so its users have no replacement to switch to.

The packages also carry weight that does nothing:
- `gzip-size` only calls zlib at level 9.
- `chalk` does what Node 22's `util.styleText` already does.
- Utils builds 25 entry files that its exports map hides.
- A second copy of `action.yml` sits in `packages/action/`.
- Some test fixtures only exist for compressors removed in v11.

### Key Decisions

- KD1. **The audit follow-ups ship as three releases; this plan is the minor.** (session-settled: user-approved — chosen over splitting this minor into two releases, and over merging it with the patch: each release can ship on its own and keeps its own semver promise.)
- KD2. **Upcoming removals are announced through the legacy tier, `doctor` and the docs, with no runtime warning.** (session-settled: user-approved — chosen over a once-per-process console warning and over docs-only notice: users are told where they already look for migration issues, with no extra noise in build logs.) Governs R6, R7, R8, R9.
- KD3. **sharp gains GIF output before imagemin is removed.** (session-settled: user-approved — chosen over accepting a GIF gap in v12: imagemin users get a v11 replacement to switch to first.) sharp re-encodes GIFs rather than optimizing them losslessly like gifsicle, so results differ. Governs R12.
- KD4. **jsonminify returns to the supported tier now, not in v12.** v12 keeps jsonminify on a new engine. If it stayed legacy, `doctor` would keep telling users to migrate off a package we are keeping. Governs R6.
- KD5. **Error wording is not API.** Wrapping errors in one place changes the message text for every compressor that does not use the shared wording today (terser, esbuild, swc, lightningcss, uglify-js, svgo, sharp, imagemin), and that ships in a minor. Governs R4.
- KD6. **Deprecate in v11.1, remove in v12.** This replaces the backlog's "deprecate in v12, remove in v13" for `buildArgs`, because v11.1 is now the deprecation release. Governs R10, R11.
- KD7. **No compressor dependency majors in this release.** Upstream majors can change output and accepted options, so they wait for v12.

### Requirements

**One compressor list**

- R1. Each compressor's name, package, export name, tier, replacement and CSS-only restriction is recorded in one list in `@node-minify/utils`. The CLI, the Action, the resolver, the benchmark defaults and `doctor` read from that list. Adding, retiring or renaming a compressor changes only that list.
- R2. The removed-compressor check runs once, during compressor resolution. The CLI, the Action, programmatic resolution and the benchmark then reject a removed name with the same message naming its replacement.
- R3. Every compressor name, alias (such as `gcc`) and label that the CLI, the Action and the resolver accept in 11.0.x resolves the same way in 11.1.0.

**Errors**

- R4. Every built-in compressor failure reaches the caller as `<compressor> minification failed: <original message>`, with the original error as its `cause`, and the wrapping is done in one shared place.
- R5. `FileOperationError` and `ValidationError` are exported from `@node-minify/utils`.

**Tiers and removal notice**

- R6. csso, imagemin and uglify-js move to the legacy tier, and jsonminify moves to the supported tier.
- R7. For csso, imagemin and uglify-js, `node-minify doctor` and the CLI's compressor list say the compressor is removed in v12 and name its replacement. Replacements: csso → lightningcss or cssnano; imagemin → sharp, or svgo for SVG; uglify-js → terser. Other legacy entries keep today's message.
- R8. Running a soon-removed compressor prints nothing extra at runtime.
- R9. The docs site's compressor pages and support-tier list mark csso, imagemin and uglify-js as removed in v12, with their replacements.

**Deprecations**

- R10. Every export v12 removes carries `@deprecated` JSDoc that names its replacement, or says there is none. The 11.1.0 changelog lists them. The list is in Deprecation List below.
- R11. Deprecated exports keep their 11.0.x behavior throughout v11.x.

**Images**

- R12. The sharp compressor accepts `gif` as an output format, both as `format` and inside `formats`.

**Footprint (no visible change)**

- R13. Reported gzip and brotli sizes are byte-identical to 11.0.x, and `gzip-size` is no longer a dependency.
- R14. CLI and benchmark output shows the same text, in color on a color-capable terminal and with no escape codes when color is off, and `chalk` is no longer a dependency.
- R15. Everything in Cleanup Inventory below is removed or merged, with no user-visible change beyond the one the inventory notes.
- R16. `bun run ci`, including `check-exports`, passes. Public exports change only by additions (R5) and deprecation markers (R10).

### Deprecation List

Removed in v12 (`docs/plans/2026-10-06-1442-feat-v12-major-release-plan.md`). None has a caller in any package `src/`, `examples/` or `docs/src` outside its own package, which was verified on 2026-10-06.

| Package | Export | Replacement |
|---|---|---|
| `@node-minify/utils` | `buildArgs`, `toBuildArgsOptions`, `BuildArgsOptions` | none |
| `@node-minify/utils` | `warnDeprecation`, `resetDeprecationWarnings` | none |
| `@node-minify/utils` | `deleteFile` | `fs.promises.unlink` |
| `@node-minify/utils` | `getSourceMapBoolean` | `extractSourceMapOption` |
| `@node-minify/utils` | `readFile`, `writeFile`, `getContentFromFiles`, `isValidFile` (sync) | their `…Async` counterparts |
| `@node-minify/utils` | `tryResolveBuiltIn`, `tryResolveNpmPackage`, `tryResolveLocalFile`, `isLocalPath`, `getKnownExportName` | `resolveCompressor`, `isBuiltInCompressor` |
| `@node-minify/utils` | `validateMinifyResult` | none; the shared run step already validates results |
| `@node-minify/utils` | object form of `wildcards` options (`WildcardOptions`, `ignore`) | pass the public folder as a string |
| `@node-minify/types` | `ImageFormat` | none |
| `@node-minify/types` | `Settings.option` (CLI-only raw `-O` string) | `options`; v12 moves the field to the CLI's own type |

### Cleanup Inventory

Items from the 2026-10-06 audit with no user-visible effect, unless noted:

- `packages/action/action.yml`, which duplicates the root `action.yml` apart from `main`, and its reference in `scripts/ci-guard-removed-compressors.sh`.
- Unused dev dependencies: `@vercel/ncc` and the `build:ncc` script (action), plus `copyfiles` and `@vitest/ui` (root). `unrun` goes only if tsdown does not need it to load its config.
- Dead test material: the `tests.babelMinify` suite, `tests/fixtures/.babelrc`, `filesJS.babelrc`, the stray `tests/tmp.webp`, and `packages/action/__tests__/package-manifest.test.ts`.
- Test-only code: `addErrorAnnotation` (action).
- Duplicated logic:
  - per-file minify-and-measure, and the reporting sequence, shared by the Action's explicit and auto modes
  - the Action's copy of utils' `DEFAULT_IGNORES`
  - core's second input-array validation
  - the `validateMinifyResult` calls inside cssnano, oxc and minify-html
  - `no-compress` re-implementing `ensureStringContent`
- Utils builds a single entry, since its exports map only exposes `.`.
- The benchmark computes each gzip and brotli size once, not twice. Visible change: when a compressor fails to load, the benchmark reports the resolver's actual error instead of "Compressor not found or not installed".
- Small simplifications:
  - the `benchmark()` wrapper that only delegates
  - the CLI's three copy-pasted tier blocks
  - the Action's benchmark-compressor parsing
  - sharp's redundant module cache
  - the old-runtime `cause` fallback in `FileOperationError`
- `packages/utils/AGENTS.md` and `AGENTS.md` updated to match R1, R4 and R5.

### Acceptance Examples

- AE1. **Covers R2.** Given `node-minify -c yui`, an Action step with `compressor: yui`, and a programmatic `resolveCompressor("yui")`, when each runs, then all three fail with the same message naming the replacement. Today the CLI and the Action word it differently.
- AE2. **Covers R4.** Given terser and a JS input with a syntax error, when it is minified, then the error starts with `terser minification failed:` and its `cause` is terser's original error.
- AE3. **Covers R6, R7.** Given a project depending on `@node-minify/csso`, when `node-minify doctor` runs, then it warns that csso is removed in v12 and to use lightningcss or cssnano, and exits 0. Given a project depending on `@node-minify/jsonminify`, then no tier warning appears.
- AE4. **Covers R12.** Given `input.png` with sharp and `format: "gif"`, when it is minified, then a GIF output is written.
- AE5. **Covers R13.** Given the same output file, when its gzip size is measured with 11.0.x and with 11.1.0, then both report the same byte count.
- AE6. **Covers R10, R11.** Given code calling the sync `readFile`, when it runs on 11.1.0, then it behaves as on 11.0.x and editors show the export as deprecated.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan covers the v11.1.0 minor only. The breakdown below is the current understanding from the 2026-10-06 session, not a committed roadmap.

- v11.1.0 minor (this plan): consistency, deprecations and footprint, nothing breaking.
  - Depends on v11.0.1 (`docs/plans/2026-10-06-1442-fix-v11-patch-fixes-plan.md`) for a publish script that reports failures.
  - Enables v12.0.0 (`docs/plans/2026-10-06-1442-feat-v12-major-release-plan.md`): v12 removes what this release deprecates, and relies on the tier notices and the sharp GIF path shipping here first.

### Scope Boundaries

- No removals, no default changes and no Node version change. Those are v12.
- No compressor dependency major upgrades (KD7). Dev-tooling majors in Renovate's dashboard (TypeScript 7, Vitest 5, Changesets 3, GitHub Actions) are outside these plans.
- No runtime deprecation warnings (R8).
- No in-memory benchmark measurement.
- `update-notifier` stays.
- GCC runtime guidance in `doctor` (backlog item 1) stays deferred.

### Dependencies / Assumptions

- v11.0.1 has shipped, or R7 of the patch plan has at least landed, before 11.1.0 is published.
- All `@node-minify/*` packages bump together (`.changeset/config.json` `fixed` group), and 11.1.0 carries a minor changeset.
- sharp 0.35 (the installed version) exposes GIF output (verified 2026-10-06).
- `gzip-size` 7.0.0 gzips at `level: 9` by default (verified 2026-10-06), so zlib at level 9 gives the same byte counts.

### Outstanding Questions

None. Both questions deferred to planning were answered on 2026-11-24:

- **Defaults stay with each consumer.** The Action's per-file-type defaults (`COMPRESSOR_MAP` in `packages/action/src/autoDetect.ts`) and the benchmark's default set (`packages/benchmark/src/runner.ts`) stay where they are. Each is typed with a `CompressorName` derived from the registry, so renaming or removing a compressor fails typecheck. The registry records what exists, and each consumer records what it picks. This is part of R1.
- **`Settings.option` is deprecated.** It joins the Deprecation List below, with `options` as its replacement. In v12 it moves to the CLI's own type.

### Sources / Research

- Compressor lists: `packages/utils/src/compressor-registry.ts`, `packages/utils/src/compressor-resolver.ts:15-32`, `packages/cli/src/config.ts:7-29`, `packages/action/src/autoDetect.ts:42-49`.
- Removed-compressor checks: `packages/cli/src/index.ts:41-48`, `packages/action/src/inputs.ts:173-186`.
- Utils exports: `packages/utils/src/index.ts:47-97`. Error classes: `packages/utils/src/error.ts:11,31`.
- `docs/plans/2026-06-22-v12-backlog.md` items 2 and 3.
- npm registry, 2026-10-06: `csso` last published 2022-08-10; `imagemin-optipng` 2020-05-24, `imagemin-gifsicle` 2020-01-21, `imagemin-mozjpeg` 2021-12-17; `uglify-js` 2024-08-29.
