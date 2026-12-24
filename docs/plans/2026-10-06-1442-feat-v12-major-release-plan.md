---
title: v12.0.0 Major Release - Plan
type: feat
date: 2026-10-06
topic: v12-major-release
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# v12.0.0 Major Release - Plan

## Goal Capsule

- **Objective:** Once Node 22 reaches end of life (2027-04-30), node-minify users can upgrade to a release that runs on supported Node versions, wraps current upstream compressors and drops compressors whose upstream is abandoned. Everything removed has a named replacement, reported by `doctor`, the CLI, the GitHub Action and a migration guide.
- **Product authority:** The 2026-10-06 audit and brainstorm session. This plan supersedes `docs/plans/2026-06-22-v12-backlog.md`; KD8 records where each backlog item went. The v11.0.1 and v11.1.0 plans are separate work and not active scope here.
- **Open blockers:** None for planning. The release cannot publish before 2027-04-30 (R3) or before v11.1.0 ships its deprecations.

---

## Product Contract

### Summary

v12 is the release Node 22's end of life forces anyway, and it carries every breaking change at once:
- Node ≥24 required.
- Compressor dependencies upgraded to their current majors.
- csso, imagemin and uglify-js removed.
- jsonminify strips trailing commas and rejects invalid JSON.
- terser as the CLI default.
- The exports deprecated in v11.1 removed.
- The Action published under `@v12`.

There is no package rename.

### Problem Frame

Node 22 support ends on 2027-04-30. Raising the minimum Node version breaks users, so node-minify needs a major release around that date whatever else happens. If other breaking cleanup ships separately, users migrate twice.

Several compressors wrap libraries that are abandoned or several majors behind. Renovate's Dependency Dashboard (issue #1589) holds these back, pending approval:
- `html-minifier-next` was pinned to ^4.19.1 with 8.x as the latest release. Done early, in v11.1.1 (2026-12-23): see KD7.
- `cssnano` is pinned to ^7.1.3; the latest is 9.x.

`google-closure-compiler` is pinned at `20240317.0.0` while npm's latest is `20260930.0.0`.

Upstream last-publish dates, as of 2026-10-06:
- `jsonminify`: 2021-12-18. No longer used since #3027 (2026-12-24): see KD4.
- `csso`: 2022-08-10.
- imagemin's plugins: 2020 to 2024, and they download native binaries at install.
- `uglify-js`: 2024-08-29. It is also the CLI's default compressor, while the Action and the docs recommend terser.

Few users are affected. In early October 2026, `@node-minify/core` 11.x had about 8.1k weekly downloads, against about 1.93M for 8.x. The breaking changes reach a small audience, and v12 has to offer something real (supported Node, current compressors) to be worth the migration.

### Key Decisions

- KD1. **v12 is built around Node 24 and current compressors, and ships after Node 22's end of life, with no rebrand.** (session-settled: user-approved — chosen over shipping v12 soon on Node 22, which would need a v13 by mid-2027 for Node 24; over a plan that only collects deprecations; and over folding in the `@mnfy` rebrand: one major covers the forced Node bump and every breaking cleanup.) Governs R1, R3, R7.
- KD2. **csso and imagemin are removed.** (session-settled: user-approved — chosen over keeping them supported: their upstreams are stale, and lightningcss/cssnano and sharp/svgo cover them.) Governs R4, R5, R6.
- KD3. **uglify-js is removed.** (session-settled: user-directed — chosen over keeping it supported, which the agent recommended: terser covers it, and it leaves in the same major that moves the CLI default off it.) Governs R4, R5, R6, R12.
- KD4. **jsonminify keeps its name and gets a new engine.** (session-settled: user-approved — chosen over removing it and publishing a new JSON package, and over removing it with no JSON minifier: users keep their import, the Action's auto mode keeps minifying `.json`, and the abandoned `jsonminify` library goes.) Governs R9, R10, R16. The engine was done early, in #3027 (2026-12-24): the package has its own linear-time minifier, which fixed slow large files (#3011). Session-settled on 2026-12-24, user-approved: keep that minifier instead of moving to `strip-json-comments`, because it already removes comments and whitespace without a dependency.
- KD5. **The CLI defaults to terser.** (session-settled: user-approved — chosen over requiring `-c` and over picking a compressor by file extension: it matches the Action and the docs, and scripts without `-c` keep working.) Governs R11, R12.
- KD6. **Removals are announced in v11.1, and the removed packages are deprecated on npm when v12 ships.** (session-settled: user-approved — chosen over a runtime warning and over docs-only notice.) The v11.1 plan owns the announcement. Governs R6.
- KD7. **Compressor upstream majors wait for v12, even when an upgrade looks compatible**, because output and accepted options can change. Governs R7, R8. Exception, session-settled on 2026-12-23: `@node-minify/html-minifier` moved from `html-minifier-next` ^4.19.1 to its continuation `html-minifier` ^5.6.1 in v11.1.1, because 4.x had XSS and ReDoS holes and no patched release. The wrapper restores the 11.1.0 defaults and still accepts `sortClassName`, `removeScriptTypeAttributes` and `removeStyleLinkTypeAttributes`.
- KD8. **Where the v12 backlog items went** (`docs/plans/2026-06-22-v12-backlog.md`):
  - Item 2: deprecated in v11.1, removed here (R13).
  - Item 3: done in v11.1.
  - Item 5: removals done here (R4).
  - Item 4 (rebrand): out of scope (KD1).
  - Item 1 (GCC guidance in `doctor`): deferred.
  - Item 6 (`Migrate.md`): done in v11.0.1.
  - Ops: the publish exit code and the `@node-minify/run` deprecation are done in v11.0.1; the major-tag push is R19.
- KD9. **The new jsonminify strips trailing commas instead of rejecting them.** (session-settled: user-approved — chosen over rejecting them as invalid JSON: JSON-with-comments files such as tsconfig often contain them, and today's engine passes them through as invalid output.) Governs R10.

### Requirements

**Runtime**

- R1. Every package declares `engines.node >=24`, and CI tests every Node release line that is maintained at release time.
- R2. `node-minify doctor` reports `engines.node` ranges that still allow Node below 24.
- R3. v12.0.0 is published to npm's `latest` tag no earlier than 2027-04-30.

**Compressor lineup**

- R4. csso, imagemin and uglify-js are no longer published from the repo. Naming one in the CLI, the Action or programmatic resolution fails with its replacement: csso → lightningcss or cssnano; imagemin → sharp, or svgo for SVG; uglify-js → terser.
- R5. `node-minify doctor` reports csso, imagemin and uglify-js as removed (errors, exit 1) wherever they appear: `package.json` files, source imports and workflow files.
- R6. When v12 publishes, each removed package is deprecated on npm with a message naming its replacement.
- R7. Each remaining compressor package depends on the current major of its upstream library at release time. `html-minifier` already does since v11.1.1 (5.x); check it again at release time.
- R8. When an upstream major changes defaults, accepted options or output, the migration guide says what changed for that node-minify compressor.

**jsonminify**

- R9. `@node-minify/jsonminify` keeps its package name and export, runs on its own minifier (`packages/jsonminify/src/strip.ts`), and does not depend on the `jsonminify` library. Done early, in #3027: see KD4.
- R10. Comments and trailing commas in input JSON are stripped, so the output is always valid JSON. Input that is still not valid JSON after that fails with an error naming jsonminify and the parse problem. Comments are done (#3027). Trailing commas and the error are left for v12: until then, both pass through without an error.

**Defaults and API**

- R11. The CLI's `--help` and the docs describe terser as the default compressor.
- R12. When `-c` is omitted, the CLI compresses with terser.
- R13. Every export listed in the v11.1 plan's Deprecation List (`docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md`) is removed.
- R14. No public export outside that list is removed or changed incompatibly.
- R14a. `FileOperationError` stops declaring its own `cause` field and drops the "older runtimes" fallback in its constructor, so `cause` is the native, non-enumerable `Error` cause, as on `wrapMinificationError`'s errors. Visible change: `Object.keys` and `JSON.stringify` no longer include `cause`, and `'cause' in error` is false when there is no original error. The migration guide says so. (Deferred from v11.1 on 2026-11-25: the field resets `cause` after `super()` under ES2022 class fields, so the fallback is what keeps `cause` set in v11. `packages/utils/__tests__/file-operation-error.test.ts` pins the v11 behavior.)

**GitHub Action**

- R15. The Action is published under a new `v12` major tag, and `srod/node-minify@v11` keeps resolving to the last v11.x release.
- R16. Auto mode still has a default compressor for every file type it handles today: js, css, html, json and svg.

**Migration**

- R17. A v12 migration guide on the docs site covers Node 24, the removed compressors and their replacements, the upstream changes from R8, jsonminify's handling of trailing commas and invalid JSON (R10), the CLI default, the removed exports and their replacements, and the `@v12` Action tag.
- R18. `node-minify doctor` presents itself as a v12 migration check and still reports v11's breaking changes, for users upgrading from v10 or earlier.

**Release pipeline**

- R19. CI can push the `v12` major tag without a manual step. At v11, `GITHUB_TOKEN` could not push a tag whose tree adds workflow files.

### Acceptance Examples

- AE1. **Covers R4.** Given `node-minify -c uglify-js -i a.js -o a.min.js`, or an Action step with `compressor: csso`, when it runs on v12, then it fails with a message that the compressor was removed in v12, naming terser (or lightningcss/cssnano).
- AE2. **Covers R5.** Given a project with `"@node-minify/imagemin": "^11.1.0"` in `package.json`, when `node-minify doctor` runs, then it reports an error naming sharp and svgo, and exits 1.
- AE3. **Covers R9, R10.** Given a `.json` input containing `// comments` and `{"b": [1,2,],}`, when jsonminify runs, then the output is `{"b":[1,2]}` with no comments. Given `{"a": }`, the run fails with an error that names jsonminify.
- AE4. **Covers R12.** Given `node-minify -i a.js -o a.min.js` with no `-c`, when it runs on v12, then the output is terser's.
- AE5. **Covers R15.** Given a workflow pinned to `srod/node-minify@v11`, when v12 is released, then the workflow keeps running the last v11.x release.
- AE6. **Covers R2.** Given a `package.json` with `"engines": { "node": ">=22" }`, when `node-minify doctor` runs on v12, then it warns that v12 requires Node 24.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan covers the v12.0.0 major only. The breakdown below is the current understanding from the 2026-10-06 session, not a committed roadmap.

- v12.0.0 major (this plan): breaking changes, after 2027-04-30.
  - Depends on v11.1.0 (`docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md`), which ships the deprecations behind R13, the removal notices behind KD6, and sharp's GIF output as imagemin's replacement.
  - Depends on v11.0.1 (`docs/plans/2026-10-06-1442-fix-v11-patch-fixes-plan.md`) for a publish script that reports failures.
  - Still to decide: the `@mnfy` rebrand, as its own future release if at all.

### Scope Boundaries

- No `@mnfy` scope rename (KD1).
- No removal of other compressors: clean-css, html-minifier, google-closure-compiler and no-compress stay.
- `update-notifier` stays in the CLI.
- No v12 prerelease on npm's `next` tag before release.
- GCC runtime guidance in `doctor` stays deferred.
- Dev-tooling majors (TypeScript, Vitest, Changesets, GitHub Actions) are outside these plans and can be taken at any time.
- No outreach to the 8.x user base beyond the migration guide.

### Dependencies / Assumptions

- Node release schedule (nodejs/Release, checked 2026-10-06):
  - 22.x ends 2027-04-30.
  - 24.x is LTS until 2028-04-30.
  - 26.x becomes LTS on 2026-10-28.
  - From 27.x, Node ships one major a year, and every release becomes LTS.
- All `@node-minify/*` packages bump together (`.changeset/config.json` `fixed` group).
- The 2026-10-06 dependency picture changes before release. R7 is judged against the upstream versions current at release time, not the gaps listed in Problem Frame.

### Outstanding Questions

**Deferred to Planning**

- How R19 is solved: a fine-grained token with workflow-write access, or a tagged tree that excludes workflow files.
- Which Node lines CI covers at release (R1), given Node's move to one major a year from 27.x.
- How the removed packages' directories, tests and docs pages are retired. v11's removal plumbing (CI guard, registry `removed` status, CLI and Action fail-fast) is the pattern.

### Sources / Research

- `docs/plans/2026-06-22-v12-backlog.md` and `docs/plans/2026-03-14-v11-plan.md`: the previous cleanup major and its removal pattern.
- `docs/src/content/docs/guides/v11-migration.md`: the structure to follow for the v12 guide.
- Renovate Dependency Dashboard: srod/node-minify issue #1589 (pending-approval majors).
- npm registry and download API, 2026-10-06:
  - Latest versions: `html-minifier-next` 8.10.6 (deprecated on 2026-12-09, continued as `html-minifier` 5.x), `google-closure-compiler` 20260930.0.0, `strip-json-comments` 5.0.3 (ESM, zero dependencies, 2025-08-08).
  - Weekly `@node-minify/core` downloads by major: 8.x ≈ 1.93M, 11.x ≈ 8.1k.
- Node.js release schedule: https://github.com/nodejs/release and https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule
