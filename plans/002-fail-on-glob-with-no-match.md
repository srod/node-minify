# Plan 002: `minify()` fails when an input glob matches no file

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat fc5f39af..HEAD -- packages/core/src/setup.ts packages/core/__tests__`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: MED (a run that used to "succeed" doing nothing now throws)
- **Depends on**: none (plan 003 is recommended first, see README)
- **Category**: bug
- **Planned at**: commit `fc5f39af`, 2026-11-13

## Why this matters

When the `input` setting is a glob such as `src/**/*.js` and it matches no
file, the result depends on the output form. With a `$1` output pattern,
`minify()` resolves with `""`, writes nothing and reports no error. With a
plain output path it throws the unrelated message `No content provided`. A typo
in a glob, or a CI job whose earlier build step produced no files, therefore
looks like success or like a confusing internal error. After this plan both
cases fail with `No files matched input pattern: <pattern>`.

Measured on 2026-11-13 against the built packages:

| `input` | `output` | Today |
|---|---|---|
| `"/tmp/x/nope/**/*.js"` | `"/tmp/x/o/$1.min.js"` | resolves `""`, writes nothing |
| `"/tmp/x/nope/**/*.js"` | `"/tmp/x/o/all.js"` | throws `No content provided` |
| `["/tmp/x/nope/*.js"]` | `"/tmp/x/o/all2.js"` | throws `No content provided` |

## Current state

- `packages/core/src/setup.ts` — builds the final settings. `setup()` (lines
  27–58) validates mandatory fields, returns early for in-memory mode
  (`settings.content !== undefined`), then calls `enhanceSettings(settings)`.
- `enhanceSettings` starts like this (lines 71–81):

  ```ts
  function enhanceSettings<T extends CompressorOptions = CompressorOptions>(
      settings: Settings<T>
  ): Settings<T> {
      let enhancedSettings = settings;

      if (enhancedSettings.input) {
          enhancedSettings = {
              ...enhancedSettings,
              ...wildcards(enhancedSettings.input, enhancedSettings.publicFolder),
          };
      }
  ```

- `wildcards` comes from `@node-minify/utils`
  (`packages/utils/src/wildcards.ts`). Behaviour you rely on:
  - string input without `*` → returns `{}` (input unchanged);
  - string input with `*` → returns `{ input: string[] }`, possibly empty;
  - array input → returns `{ input: string[] }`; when no item contains `*` the
    items are returned as they are (with `publicFolder` prefixed).
- Errors in `setup.ts` are plain `Error`s with short messages, e.g.
  `throw new Error("input is mandatory.")`. Match that. Do not use
  `ValidationError`: `@node-minify/utils` does not export it.
- `packages/core/__tests__/setup.test.ts` mocks `wildcards`, so it cannot test
  this. `packages/core/__tests__/compress_async.test.ts:25-26` passes explicit
  `input: []` / `output: []`; that case must keep working.

Repo conventions that apply (from `AGENTS.md`):

- 4-space indent, double quotes, semicolons, ES5 trailing commas (Biome).
- Source files start with the header
  `/*!\n * node-minify\n * Copyright (c) 2011-2026 Rodolphe Stoclin\n * MIT Licensed\n */`.
- Local imports include the `.ts` extension. `node:` prefix for Node built-ins.
- Never use `any`, `as unknown as T`, `@ts-ignore`, `@ts-nocheck`, or
  `@ts-expect-error` in `src/`.
- User-facing changes need a changeset file in `.changeset/`.

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Install | `bun install --frozen-lockfile` | exit 0 |
| Build (needed once before typecheck) | `bun run build` | exit 0 |
| Tests (core) | `bun run test packages/core` | all pass |
| Tests (all) | `bun run test` | all pass (71 files / 1054 tests at planning time, plus yours) |
| Lint | `bun run lint` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |

The full test run takes about 40 seconds and needs a JDK for the
google-closure-compiler tests.

## Scope

**In scope** (the only files you should modify):
- `packages/core/src/setup.ts`
- `packages/core/__tests__/setup-no-match.test.ts` (create)
- `.changeset/fail-on-glob-with-no-match.md` (create)
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- `packages/utils/src/wildcards.ts` — `wildcards` is a public export; its
  return value must not change.
- `packages/action/src/discover.ts` — the GitHub Action has its own
  "No files found matching patterns" warning; leave it.
- `packages/cli/` — the CLI calls `minify()`, so it gets the new error for free.
- Any existing test file.

## Git workflow

- Branch off `develop`: `advisor/002-fail-on-glob-with-no-match`.
- Conventional commits. Suggested:
  `fix(core): fail when an input glob matches no file`.
- Do NOT push or open a PR.

## Steps

### Step 1: Write the failing tests

Create `packages/core/__tests__/setup-no-match.test.ts`. Do **not** mock
`@node-minify/utils` in this file. Use a glob that cannot match, built from the
OS temp directory so nothing depends on the repo layout:

```ts
/*!
 * node-minify
 * Copyright (c) 2011-2026 Rodolphe Stoclin
 * MIT Licensed
 */

import os from "node:os";
import path from "node:path";
import type { Compressor } from "@node-minify/types";
import { describe, expect, test } from "vitest";
import { setup } from "../src/setup.ts";

const compressor: Compressor = async () => ({ code: "" });
const noMatch = path
    .join(os.tmpdir(), "node-minify-no-such-dir", "**", "*.js")
    .replaceAll("\\", "/");
```

Tests to write (all call `setup({...})` synchronously inside
`expect(() => …)`):

1. string glob + `$1` output (`"out/$1.min.js"`) → `toThrow("No files matched input pattern")`.
2. string glob + plain output (`"out.js"`) → same.
3. array containing only that glob (`[noMatch]`) + plain output (`"out.js"`) → same.
4. The message contains the pattern: `toThrow(noMatch)`.
5. A non-glob string input that does not exist (`"missing.js"`, output
   `"out.js"`) → does **not** throw from `setup` (missing plain files keep
   failing later, at read time, as today).
6. In-memory mode (`content: "var a = 1;"`, no `input`) → does not throw.

**Verify**: `bun run test packages/core` → tests 1–4 fail, 5–6 pass.

### Step 2: Throw in `enhanceSettings`

In `packages/core/src/setup.ts`, change the first `if` block of
`enhanceSettings` to:

```ts
    if (enhancedSettings.input) {
        const requestedInput = enhancedSettings.input;
        enhancedSettings = {
            ...enhancedSettings,
            ...wildcards(requestedInput, enhancedSettings.publicFolder),
        };

        const patterns = [requestedInput].flat();
        const hasWildcard = patterns.some((pattern) => pattern.includes("*"));
        if (
            hasWildcard &&
            Array.isArray(enhancedSettings.input) &&
            enhancedSettings.input.length === 0
        ) {
            throw new Error(
                `No files matched input pattern: ${patterns.join(", ")}`
            );
        }
    }
```

Add `@throws {Error} When an input glob matches no file` to the JSDoc of
`enhanceSettings` and of `setup`.

Only a run where **every** resolved input is gone throws. An array where one
glob matches and another does not keeps working; that is intended.

**Verify**: `bun run test packages/core` → all pass.

### Step 3: Run the whole suite

**Verify**: `bun run test` → all pass. If an existing test now fails with
`No files matched input pattern`, that test relied on the old silent
behaviour: STOP and report its name and file. Do not edit it.

### Step 4: Add the changeset

Create `.changeset/fail-on-glob-with-no-match.md`:

```md
---
"@node-minify/core": patch
---

Fail when an `input` glob matches no file.

`minify()` used to resolve with an empty string and write nothing when a wildcard input such as `src/**/*.js` matched nothing and the output used `$1`; with a plain output it failed with `No content provided`. Both cases now throw `No files matched input pattern: <pattern>`. Explicit empty arrays and in-memory `content` are unaffected.
```

**Verify**: `bun run lint && bun run typecheck` → both exit 0.

## Test plan

- New file `packages/core/__tests__/setup-no-match.test.ts` with the six cases
  in Step 1.
- Structural pattern: `packages/core/__tests__/setup.test.ts` (same imports and
  `compressor` stub), minus its `vi.mock` block.
- Verification: `bun run test` → all pass, 6 new tests.

## Done criteria

- [ ] `bun run test` exits 0; `setup-no-match.test.ts` has 6 passing tests
- [ ] `bun run lint` exits 0
- [ ] `bun run typecheck` exits 0
- [ ] `grep -n "No files matched input pattern" packages/core/src/setup.ts` returns one match
- [ ] `git diff --stat fc5f39af -- packages/utils` is empty
- [ ] `.changeset/fail-on-glob-with-no-match.md` exists
- [ ] `git status --short` lists only the in-scope files
- [ ] `plans/README.md` status row updated

## STOP conditions

- `enhanceSettings` in `packages/core/src/setup.ts` does not start with the
  excerpt above.
- An existing test fails after Step 2 (see Step 3).
- Test 5 or 6 fails after Step 2: the check is catching more than globs.
- The fix seems to need a change in `packages/utils`.

## Maintenance notes

- This is released as a patch because the old behaviour was a silent no-op or a
  wrong error. A user whose build deliberately tolerated an empty glob will now
  see a failure; the maintainer may prefer to ship it in a minor. That is a
  release-note decision, not a code change.
- `docs/plans/2026-10-06-1442-fix-v11-patch-fixes-plan.md` (U1) removes the
  default `buffer` from the same file (`defaultSettings`, lines 16–19). The two
  changes touch different blocks and should merge cleanly.
- Reviewer: check that explicit `input: []` (used by
  `compress_async.test.ts`) and in-memory mode still pass.
