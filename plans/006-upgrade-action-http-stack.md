# Plan 006: The GitHub Action no longer bundles undici 5

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat fc5f39af..HEAD -- packages/action/package.json packages/action/src bun.lock`
> `bun.lock` changes often (dependency bots); that alone is not a STOP. If
> `packages/action/package.json` or `packages/action/src` changed, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S if the two majors are drop-in, M if types changed
- **Risk**: MED (two major-version dependency bumps in the Action)
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `fc5f39af`, 2026-11-13

## Why this matters

The GitHub Action (`packages/action`) is shipped as one bundled file, so its
dependencies run inside other people's CI jobs with their `GITHUB_TOKEN`. Its
two `@actions/*` dependencies pull in `undici@5.29.0`, the last 5.x release.
`bun audit` lists high-severity advisories against it that are only fixed in
undici 6, including a TLS certificate validation issue
(`GHSA-2m5v-pch6-74hx`, fixed in 6.29.1). No 5.x fix exists, so the way out is
to move to the `@actions/*` majors that depend on undici 6.

## Current state

- `packages/action/package.json`, `dependencies` (lines 62–73):

  ```json
      "dependencies": {
          "@actions/core": "^1.11.1",
          "@actions/github": "^6.0.1",
          "@node-minify/benchmark": "workspace:*",
          ...
  ```

- `bun.lock` resolves them to `@actions/core@1.11.1`,
  `@actions/github@6.0.1`, `@actions/http-client@2.2.3` and `undici@5.29.0`.
- `bun audit` (2026-11-13) shows these paths to the vulnerable copy:

  ```
  undici@5.29.0, 7.30.1, 8.12.4
    workspace:@node-minify/action > @actions/github > undici
    workspace:@node-minify/action > @actions/core > @actions/http-client > undici
  ```

  The 7.x and 8.x copies belong to the docs site tooling and are not affected.
- Latest versions on npm on 2026-11-13:

  | Package | Latest | undici range it depends on |
  |---|---|---|
  | `@actions/core` | 3.0.1 | via `@actions/http-client@^4.0.0` → `undici ^6.23.0` |
  | `@actions/github` | 9.1.1 | `undici ^6.23.0` |
  | `undici` 6.x line | 6.29.1 | — |

  Both new majors are ESM-only (`"type": "module"`). That is fine here: this
  repo is ESM and the action is bundled with `bun build`.
- What the action uses from these packages (`packages/action/src/`):
  - `@actions/core`: `getInput`, `getBooleanInput`, `info`, `warning`, `error`,
    `notice`, `setFailed`, `setOutput`, `summary` (`addHeading`, `addTable`,
    `addRaw`, `write`), and `import * as core` in `discover.ts`.
  - `@actions/github`: `context` (`context.repo`,
    `context.payload.pull_request`) and `getOctokit` (calls
    `octokit.rest.issues.listComments`, `createComment`, `updateComment`,
    `octokit.rest.repos.getContent`).
- Ten test files under `packages/action/__tests__/` mock these two modules with
  `vi.mock("@actions/core", …)` / `vi.mock("@actions/github", …)`.
- Build script (`packages/action/package.json`):
  `bun build src/index.ts --outdir dist --target node --format esm --bundle --minify && cp src/index.d.ts dist/index.d.ts`.
  `packages/action/dist/` is git-ignored; the release workflow builds it.

Why not an `overrides` entry: Bun's `overrides` is global to the workspace. It
would also force the docs tooling's undici 7 and 8 down to 6, and
`@actions/http-client@2` only declares `undici ^5`, so the result would be
untested. Do not use `overrides`.

Repo conventions that apply (from `AGENTS.md`): never use `any`,
`as unknown as T`, `@ts-ignore`, `@ts-nocheck`, or `@ts-expect-error` in
`src/`. In test files `@ts-expect-error` needs a reason on the same line.

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Install (updates `bun.lock`) | `bun install` | exit 0 |
| Build everything | `bun run build` | exit 0 |
| Tests (action) | `bun run test packages/action` | all pass |
| Lint | `bun run lint` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Audit | `bun audit` | see Done criteria (other advisories remain; exit code is non-zero and that is expected) |

## Scope

**In scope** (the only files you should modify):
- `packages/action/package.json` (the two version ranges only)
- `bun.lock` (only as rewritten by `bun install`)
- `packages/action/src/*.ts` and `packages/action/__tests__/*.ts` — **only**
  if `bun run typecheck` or the tests fail after the bump, and only the lines
  needed to fix that failure
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- Root `package.json` — no `overrides` or `resolutions`.
- `@vercel/ncc` and the `build:ncc` script in `packages/action/package.json` —
  the maintainer's plan
  `docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md` removes them.
- Any other dependency version, in any package. In particular do not run
  `bun update` or `bun audit fix`: they rewrite unrelated versions.
- The `imagemin` advisories that `bun audit` also prints — the maintainer has
  planned that package's removal for v12.
- Root `action.yml` and `packages/action/action.yml`.

No changeset is needed: `@node-minify/action` is `"private": true` and is not
published to npm.

## Git workflow

- Branch off `develop`: `advisor/006-upgrade-action-http-stack`.
- Conventional commits, as the dependency commits in this repo, e.g.
  `fix(deps): update dependency postcss to v8.5.32`. Suggested:
  `fix(deps): update @actions/core to v3 and @actions/github to v9`.
- Do NOT push or open a PR.

## Steps

### Step 1: Record the baseline

Run `bun run build`, then `bun run test packages/action` and
`bun run typecheck`.

**Verify**: all three exit 0. Note the number of passing action tests. If any
fails before you changed anything, STOP.

### Step 2: Bump the two ranges and install

In `packages/action/package.json` change exactly these two lines:

```json
        "@actions/core": "^3.0.1",
        "@actions/github": "^9.1.1",
```

Then run `bun install`.

**Verify**:
- `grep -c '"undici@5\.' bun.lock` → `0`
- `grep -oE '"undici@6\.[0-9]+\.[0-9]+' bun.lock | sort -u` → at least one
  line, and every line is `"undici@6.29.1` or a higher 6.x version
- `git diff --stat` lists only `packages/action/package.json` and `bun.lock`

### Step 3: Typecheck and test

Run `bun run build`, `bun run typecheck`, `bun run test packages/action`.

If all pass, go to Step 4.

If `typecheck` fails in `packages/action/src/` or a test fails:

- Fix only the reported lines, by adapting to the new package's types. Typical
  causes: a renamed type import, or a stricter return type on an
  `octokit.rest.*` call.
- Do not add `any`, casts through `unknown`, or `@ts-expect-error` in `src/`.
- If a test mock no longer matches the real module shape, update the mock to
  match, keeping what the test asserts.
- If more than about 30 lines across `src/` need to change, or a fix needs one
  of the banned constructs, STOP and report the errors.

**Verify**: `bun run typecheck` exits 0; `bun run test packages/action` passes
with the same number of tests as in Step 1.

### Step 4: Check the bundle builds and loads

```bash
bun run --filter '@node-minify/action' build
node --check packages/action/dist/index.js && echo syntax-ok
```

**Verify**: build exits 0 and `syntax-ok` is printed.

### Step 5: Audit and lint

Run `bun audit` and read the `undici@…` block, for your report only. The
lockfile check from Step 2 is the gate: a new undici 6 advisory published after
this plan was written would not be your failure.

**Verify**:
- `grep -c '"undici@5\.' bun.lock` → `0`
- `bun run lint` exits 0
- In your report, state whether `bun audit` still lists a path
  `@node-minify/action > … > undici`, and for which advisory.

## Test plan

- No new tests: the dependency is exercised by the existing action suite
  (10 files mock the two modules; `packages/action/__tests__/` has the rest).
- Verification: `bun run test packages/action` → same test count as the
  baseline, all passing. Then `bun run test` → all pass.

## Done criteria

- [ ] `grep -c '"undici@5\.' bun.lock` prints `0`
- [ ] Every `"undici@6.` version in `bun.lock` is 6.29.1 or higher
- [ ] `bun run typecheck` exits 0
- [ ] `bun run test` exits 0
- [ ] `bun run lint` exits 0
- [ ] `bun run --filter '@node-minify/action' build` exits 0 and `node --check packages/action/dist/index.js` exits 0
- [ ] `git diff fc5f39af -- package.json | wc -l` prints `0` (root manifest untouched)
- [ ] `git status --short` lists only in-scope files (`packages/action/dist/` is ignored and must not appear)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The baseline in Step 1 fails.
- After `bun install`, `bun.lock` still contains `undici@5.` — something else
  depends on undici 5. Report which package
  (`grep -n 'undici": "\^5' bun.lock`).
- `bun install` changes files other than `packages/action/package.json` and
  `bun.lock`.
- `bun.lock` shows many unrelated version changes (more than the `@actions/*`,
  `@octokit/*`, `undici` and their direct dependencies). Revert with
  `git checkout bun.lock packages/action/package.json` and report.
- Step 3's limits are exceeded.
- The newer `@actions/*` packages declare a Node engine higher than 22
  (check `node_modules/@actions/core/package.json`); the action's manifest runs
  on `node24`, but the packages must still install on Node 22 for CI.

## Maintenance notes

- The fix reaches users only when the action is next released: the release
  workflow (`.github/workflows/release-action.yml`) rebuilds
  `packages/action/dist/` and moves the `v11` tag.
- Not verified by this plan: a real run of the action in GitHub Actions. After
  the maintainer pushes, the `Test node-minify Action` workflow covers it.
- Reviewer: look at the `bun.lock` diff for unrelated version movement, and at
  any edits under `packages/action/src/` — there should be few or none.
- `bun audit` is not a CI gate today. Adding one was left out because the
  `imagemin` advisories would fail it until v12.
