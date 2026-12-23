# Plan 003: "Should throw" tests fail when nothing throws

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**:
> `git diff --stat fc5f39af..HEAD -- packages/core/__tests__/core.test.ts packages/cssnano/__tests__ packages/esbuild/__tests__ packages/google-closure-compiler/__tests__ packages/lightningcss/__tests__ packages/swc/__tests__ packages/terser/__tests__ packages/uglify-js/__tests__`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW (test files only)
- **Depends on**: none
- **Category**: tests
- **Planned at**: commit `fc5f39af`, 2026-11-13

## Why this matters

Fourteen negative tests put their only assertion inside a `catch` block. If the
code under test stops throwing, the `try` returns normally, no assertion runs,
and the test passes. These tests guard the validation every user call goes
through (missing compressor, missing input or output, invalid JS or CSS). After
this plan each of them fails when the expected error is not thrown.

## Current state

Two shapes exist. Shape A (core, 6 sites) checks a message:

```ts
            try {
                return await minify(settings);
            } catch (err: unknown) {
                if (err instanceof Error) {
                    return expect(err.toString()).toEqual(
                        "Error: compressor is mandatory."
                    );
                }
            }
```

Shape B (compressor packages, 8 sites) checks nothing useful. Site 9 has
`toBeInstanceOf(Error)` instead of `not.toBeNull()`; treat it the same way:

```ts
        try {
            return await minify(settings);
        } catch (err) {
            return expect(err).not.toBeNull();
        }
```

The target shape already exists in this repo, at
`packages/core/__tests__/core.test.ts:194-206`:

```ts
            await expect(minify(settings)).rejects.toThrow(
                "When output is an array, input must also be an array"
            );
```

`toThrow("text")` passes when the error's `message` **contains** `text`. Note
that `err.toString()` is `"Error: <message>"`, so drop the `Error: ` prefix.

### The 14 sites

Line numbers are for the `catch` line at commit `fc5f39af`.

| # | File | `catch` line | Test name | Replace with `.rejects.toThrow(…)` argument |
|---|---|---|---|---|
| 1 | `packages/core/__tests__/core.test.ts` | 43 | should throw an error if binary does not exist (first one, in `Fake binary`) | `"compressor should be a function, maybe you forgot to install the compressor"` |
| 2 | same | 63 | should throw an error if no compressor | `"compressor is mandatory."` |
| 3 | same | 80 | should throw an error if no input | `"input is mandatory."` |
| 4 | same | 97 | should throw an error if no output | `"output is mandatory."` |
| 5 | same | 118 | should show throw on type option | `"compressor is mandatory."` |
| 6 | same | 172 | should throw an error if binary does not exist (second one, in `Should be OK`) | `"compressor should be a function, maybe you forgot to install the compressor"` |
| 7 | `packages/cssnano/__tests__/cssnano.test.ts` | 46 | (invalid CSS) | no argument |
| 8 | `packages/esbuild/__tests__/esbuild.test.ts` | 60 | should throw an error for invalid js | no argument |
| 9 | same | 105 | should throw an error if type is not specified | `"You must specify a type: js or css"` |
| 10 | `packages/google-closure-compiler/__tests__/google-closure-compiler.test.ts` | 56 | (invalid JS) | no argument |
| 11 | `packages/lightningcss/__tests__/lightningcss.test.ts` | 60 | (invalid CSS) | no argument |
| 12 | `packages/swc/__tests__/swc.test.ts` | 49 | (invalid JS) | no argument |
| 13 | `packages/terser/__tests__/terser.test.ts` | 44 | should throw an error | no argument |
| 14 | `packages/uglify-js/__tests__/uglify-js.test.ts` | 40 | (invalid JS) | no argument |

"No argument" means `await expect(minify(settings)).rejects.toThrow();`. The
message text of third-party minifiers is not stable across their versions, so
do not assert on it.

Confirmed on 2026-11-13 by running each case against the built packages: all 14
currently throw, so every converted test should pass on the first run.

Two sites are deliberately **not** in the list:

- `packages/oxc/__tests__/oxc.test.ts:49` — owned by
  `plans/001-oxc-report-parse-errors.md`. If that file still contains
  `catch (err` when you run this plan, leave it alone.
- `packages/action/__tests__/inputs.test.ts:290` — already guarded by a
  `toThrow` assertion a few lines above it (line 286). Leave it.

Repo conventions that apply (from `AGENTS.md`):

- 4-space indent, double quotes, semicolons, ES5 trailing commas (Biome).
- Test files are typechecked. Several of these tests carry a
  `// @ts-expect-error …` comment inside the `settings` object. Do not move,
  edit or delete those comments and do not change the `settings` objects.

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Install | `bun install --frozen-lockfile` | exit 0 |
| Build (needed once before typecheck) | `bun run build` | exit 0 |
| Tests (one package) | `bun run test packages/core` | all pass |
| Tests (all) | `bun run test` | all pass |
| Lint | `bun run lint` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Suppression guard | `bash scripts/ci-guard-type-suppressions.sh` | prints `Guard passed` |

The google-closure-compiler tests need a JDK and take about a second each.

## Scope

**In scope** (the only files you should modify):
- `packages/core/__tests__/core.test.ts`
- `packages/cssnano/__tests__/cssnano.test.ts`
- `packages/esbuild/__tests__/esbuild.test.ts`
- `packages/google-closure-compiler/__tests__/google-closure-compiler.test.ts`
- `packages/lightningcss/__tests__/lightningcss.test.ts`
- `packages/swc/__tests__/swc.test.ts`
- `packages/terser/__tests__/terser.test.ts`
- `packages/uglify-js/__tests__/uglify-js.test.ts`
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- Anything under a `src/` directory. This plan changes no product code.
- `packages/oxc/__tests__/oxc.test.ts` and
  `packages/action/__tests__/inputs.test.ts` (see above).
- `tests/fixtures.ts` — its weak `not.toBeNull()` assertion is a separate,
  larger finding.
- Tests that are not in the table, even if they look weak.

No changeset is needed: nothing user-facing changes.

## Git workflow

- Branch off `develop`: `advisor/003-make-throw-tests-falsifiable`.
- Conventional commits. Suggested: one commit,
  `test: make negative tests fail when nothing throws`.
- Do NOT push or open a PR.

## Steps

### Step 1: Convert the six core sites

In `packages/core/__tests__/core.test.ts`, for rows 1–6, replace the whole
`try { … } catch (err: unknown) { … }` block with one statement, for example
for row 2:

```ts
            await expect(minify(settings)).rejects.toThrow(
                "compressor is mandatory."
            );
```

Keep the `const settings: Settings = { … };` above it exactly as it is.

**Verify**: `bun run test packages/core` → all pass.

### Step 2: Convert the eight compressor sites

For rows 7–14, replace the `try { … } catch (err) { … }` block with
`await expect(minify(settings)).rejects.toThrow();`, or with the argument from
the table for row 9.

**Verify**: run each package, e.g. `bun run test packages/esbuild`; then
`bun run test` → all pass.

### Step 3: Prove one converted test can now fail

This is a temporary check; revert it before committing.

1. In `packages/core/__tests__/core.test.ts`, in the test for row 3
   (`should throw an error if no input`), temporarily add
   `input: filesJS.oneFile,` to the `settings` object.
2. Run `bun run test packages/core` → that test must now **fail** (the promise
   resolves instead of rejecting).
3. Remove the line you added.

**Verify**: `git diff packages/core/__tests__/core.test.ts | grep -c "oneFile,"`
prints `0`, and `bun run test packages/core` passes again.

### Step 4: Lint, typecheck, guard

**Verify**: `bun run lint && bun run typecheck && bash scripts/ci-guard-type-suppressions.sh`
→ all exit 0. If `typecheck` reports an unused `@ts-expect-error`, you changed
a `settings` object; restore it.

## Test plan

- No new tests. Fourteen existing tests change shape.
- Pattern: `packages/core/__tests__/core.test.ts:194-206`.
- Verification: `bun run test` → same number of tests as before, all passing.

## Done criteria

- [ ] `bun run test` exits 0
- [ ] `bun run lint` exits 0
- [ ] `bun run typecheck` exits 0
- [ ] `bash scripts/ci-guard-type-suppressions.sh` prints `Guard passed`
- [ ] `grep -rnE "catch \(err(: unknown)?\)" packages/*/__tests__ --include="*.test.ts"` returns at most two lines: `packages/action/__tests__/inputs.test.ts` and (only if plan 001 has not run) `packages/oxc/__tests__/oxc.test.ts`
- [ ] `git status --short` lists only in-scope files; no path contains `/src/`
- [ ] `plans/README.md` status row updated

## STOP conditions

- A converted test fails because the promise **resolved** (message like
  "promise resolved … instead of rejecting"). That is a real product bug this
  plan just exposed. Do not weaken the test; report the test name.
- A converted core test fails because the message differs from the table.
  Report the actual message.
- A file in the table does not contain the `try`/`catch` shape shown.
- The google-closure-compiler tests fail with a timeout or "java" error: a JDK
  is missing from the machine. Report it; do not skip the tests.

## Maintenance notes

- New negative tests should use `await expect(promise).rejects.toThrow(…)`.
  A lint rule cannot express "assertion only inside catch" in Biome today, so
  this stays a review point.
- Deferred: `tests/fixtures.ts:68-70` asserts only
  `expect(result).not.toBeNull()` for every shared compressor case. Fixing that
  needs per-format expectations and is a separate plan.
