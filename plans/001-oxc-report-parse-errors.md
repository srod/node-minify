# Plan 001: The oxc compressor reports oxc's own parse errors

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat fc5f39af..HEAD -- packages/oxc/src packages/oxc/__tests__`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `fc5f39af`, 2026-11-13

## Why this matters

`oxc-minify` does not throw on a JavaScript syntax error. It resolves with
`code: ""` and puts the problem in an `errors` array. The `@node-minify/oxc`
wrapper never looks at that array. Today a syntax error therefore reaches the
user as the unrelated message `No content provided` (thrown later, when the
empty string is written to disk). With `allowEmptyOutput: true` it is worse:
nothing is written and the run reports success. After this plan the user sees
`oxc minification failed: <oxc's message>`.

## Current state

- `packages/oxc/src/index.ts` — the whole wrapper (47 lines). The relevant part,
  lines 32–46:

  ```ts
      try {
          const result = await oxcMinify("input.js", contentStr, {
              sourcemap: sourceMap,
              ...restOptions,
          });

          validateMinifyResult(result, "oxc");

          return {
              code: result.code,
              map: result.map ? JSON.stringify(result.map) : undefined,
          };
      } catch (error) {
          throw wrapMinificationError("oxc", error);
      }
  ```

- `wrapMinificationError(name, error)` (from `@node-minify/utils`, defined in
  `packages/utils/src/errors.ts:14-23`) returns
  `new Error("<name> minification failed: <message>", { cause })`.
- The oxc result type (`node_modules/oxc-minify/index.d.ts`):

  ```ts
  export interface MinifyResult {
    code: string
    map?: SourceMap
    errors: Array<OxcError>
    ...
  }
  export interface OxcError {
    severity: Severity          // 'Error' | 'Warning' | 'Advice'
    message: string
    labels: Array<ErrorLabel>
    helpMessage: string | null
    codeframe: string | null
  }
  ```

- Confirmed on 2026-11-13 by calling the library directly:
  `minify("input.js", "var a = ;;; function (", {})` resolves with
  `{ code: "", errors: [ <1 item> ] }`.
- `packages/oxc/__tests__/oxc-error.test.ts` — mocks `oxc-minify` with
  `vi.doMock` and imports `../src/index.ts` after the mock. It has one test
  today (`should wrap unexpected errors`). Use it as the pattern.
- `packages/oxc/__tests__/oxc.test.ts:40-52` — an existing test that cannot
  fail (the assertion is inside `catch`):

  ```ts
      test("should throw an error for invalid js", async () => {
          const settings: Settings = {
              compressor: oxc,
              input: filesJS.errors,
              output: filesJS.fileJSOut,
          };

          try {
              return await minify(settings);
          } catch (err) {
              return expect(err).not.toBeNull();
          }
      });
  ```

Repo conventions that apply (from `AGENTS.md`):

- 4-space indent, double quotes, semicolons, ES5 trailing commas (Biome).
- Never use `any`, `as unknown as T`, `@ts-ignore`, or `@ts-nocheck`. Never use
  `@ts-expect-error` in `src/`. In test files `@ts-expect-error` needs a reason
  on the same line, exactly as in `oxc-error.test.ts:28`.
- Do not remove JSDoc from exported functions.
- User-facing changes need a changeset file in `.changeset/`.

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Install | `bun install --frozen-lockfile` | exit 0 |
| Build (needed once before typecheck) | `bun run build` | exit 0 |
| Tests (this package) | `bun run test packages/oxc` | all pass |
| Lint | `bun run lint` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Suppression guard | `bash scripts/ci-guard-type-suppressions.sh` | prints `Guard passed` |

## Scope

**In scope** (the only files you should modify):
- `packages/oxc/src/index.ts`
- `packages/oxc/__tests__/oxc-error.test.ts`
- `packages/oxc/__tests__/oxc.test.ts` (only the test at lines 40–52)
- `.changeset/oxc-report-parse-errors.md` (create)
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- `packages/utils/src/errors.ts` — `validateMinifyResult` and
  `wrapMinificationError` are shared; a separate maintainer plan
  (`docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md`) reworks them.
  Keep the existing `validateMinifyResult(result, "oxc")` call.
- Every other compressor package.
- The `oxc-minify` dependency version.

## Git workflow

- Branch off `develop`: `advisor/001-oxc-report-parse-errors`.
- Conventional commits, as in this repo's history, e.g.
  `fix(release): fail the publish job instead of swallowing npm errors`.
  Suggested: `fix(oxc): report oxc parse errors instead of an empty result`.
- Do NOT push or open a PR.

## Steps

### Step 1: Add the failing tests

In `packages/oxc/__tests__/oxc-error.test.ts`, add two tests inside the
existing `describe`, following the existing `vi.doMock` pattern:

1. `should throw when oxc reports an error` — mock `minify` to resolve with
   `{ code: "", errors: [{ severity: "Error", message: "Unexpected token", labels: [], helpMessage: null, codeframe: null }] }`.
   Assert
   `await expect(oxc({ settings: {}, content: "var a = ;" })).rejects.toThrow("oxc minification failed: Unexpected token");`
   Put the same `// @ts-expect-error testing invalid input: settings is missing required fields`
   comment on the line above the `oxc(` call, as the existing test does.
2. `should not throw when oxc reports only warnings` — mock `minify` to resolve
   with `{ code: "var x=1;", errors: [{ severity: "Warning", message: "w", labels: [], helpMessage: null, codeframe: null }] }`.
   Assert the call resolves and its `code` equals `"var x=1;"`. This test
   passes `settings: {}` too, so it needs the same `// @ts-expect-error …`
   comment on the line above its `oxc(` call.

The mocked results need only `code` and `errors`; do not add `map`.

**Verify**: `bun run test packages/oxc` → test 1 fails (it resolves instead of
rejecting), test 2 passes, all other tests pass.

### Step 2: Check `result.errors` in the wrapper

In `packages/oxc/src/index.ts`, inside the existing `try`, directly after the
`await oxcMinify(...)` call and **before** `validateMinifyResult(result, "oxc")`,
add:

```ts
        // String(): Severity is an ambient const enum, unusable under isolatedModules
        const errors = result.errors.filter(
            (error) => String(error.severity) === "Error"
        );
        if (errors.length > 0) {
            throw new Error(errors.map((error) => error.message).join("; "));
        }
```

The existing `catch` wraps it, which gives the `oxc minification failed: …`
prefix. Do not add a second `try`. Update the function's JSDoc with one line:
`@throws {Error} When oxc reports a parse error`.

Keep the `String(...)` wrapper. `Severity` is declared as a `const enum` in
`oxc-minify`'s type file, so comparing it directly with the string `"Error"`
is a type error, and importing the enum is not possible in this repo's
TypeScript setup. Do not import `Severity`.

**Verify**: `bun run test packages/oxc` → all pass, including both new tests.

### Step 3: Make the existing invalid-JS test able to fail

In `packages/oxc/__tests__/oxc.test.ts`, replace the `try { … } catch { … }`
block of the test `should throw an error for invalid js` (lines 47–51) with:

```ts
        await expect(minify(settings)).rejects.toThrow(
            "oxc minification failed"
        );
```

Leave the `settings` object unchanged.

**Verify**: `bun run test packages/oxc` → all pass.

### Step 4: Add the changeset

Create `.changeset/oxc-report-parse-errors.md` with exactly this shape (all
packages version together, so naming one package is enough):

```md
---
"@node-minify/oxc": patch
---

Fix the oxc compressor ignoring parse errors reported by `oxc-minify`.

A JavaScript syntax error used to surface as `No content provided`, or as a silent success when `allowEmptyOutput` was set. It now fails with `oxc minification failed: <oxc's message>`.
```

**Verify**: `bun run lint && bun run typecheck && bash scripts/ci-guard-type-suppressions.sh`
→ all exit 0.

## Test plan

- New tests: the two in Step 1, in `packages/oxc/__tests__/oxc-error.test.ts`
  (error severity rejects with the prefixed message; warning-only resolves).
- Changed test: Step 3 turns an unfalsifiable test into a real assertion against
  the real `oxc-minify` and the fixture `tests/fixtures/js-errors/fixture-1-error.js`.
- Pattern: the existing test in `oxc-error.test.ts`.
- Verification: `bun run test packages/oxc` → all pass.

## Done criteria

- [ ] `bun run test packages/oxc` exits 0, with 2 more tests than before
- [ ] `bun run lint` exits 0
- [ ] `bun run typecheck` exits 0
- [ ] `bash scripts/ci-guard-type-suppressions.sh` prints `Guard passed`
- [ ] `grep -n "result.errors" packages/oxc/src/index.ts` returns one match
- [ ] `grep -n "catch (err" packages/oxc/__tests__/oxc.test.ts` returns no matches
- [ ] `.changeset/oxc-report-parse-errors.md` exists
- [ ] `git status --short` lists only the in-scope files
- [ ] `plans/README.md` status row updated

## STOP conditions

- The code in `packages/oxc/src/index.ts` does not match the excerpt above.
- The installed `oxc-minify` `MinifyResult` type has no `errors` field
  (check `node_modules/oxc-minify/index.d.ts`).
- After Step 2, a test in `packages/oxc/__tests__/oxc.test.ts` that compresses a
  valid fixture starts failing. That would mean oxc reports `Error` severity
  for valid input; report the message instead of loosening the filter.
- The fix seems to need a change in `packages/utils`.

## Maintenance notes

- If `oxc-minify` later starts throwing on parse errors, the new check becomes
  dead code and can be removed; the tests will still pass.
- The message joins only `message`. oxc also provides `codeframe` (source
  position). Adding it was left out to keep the error one line; revisit if
  users ask where the syntax error is.
- Reviewer: check that warnings do not fail the run (test 2).
