# Plan 005: The deprecated composite action is removed from the repository

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat fc5f39af..HEAD -- .github/actions scripts/ci-guard-removed-compressors.sh`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `fc5f39af`, 2026-11-13

## Why this matters

The repository contains two GitHub Actions. The supported one is the bundled
JavaScript action (root `action.yml` + `packages/action/`). The other,
`.github/actions/node-minify/`, is an older composite action that already
prints a deprecation warning on every run. It has two unsafe patterns: it
substitutes workflow inputs directly into a shell script, and it installs
`@node-minify/*` packages at run time with no version pin. Nothing in this
repository uses it. The maintainer confirmed on 2026-11-13 that the action has
not been released publicly, so it can be deleted instead of hardened.

## Current state

- `.github/actions/node-minify/` holds exactly three tracked files:
  `README.md`, `action.yml`, `minify.ts`. It is the only directory under
  `.github/actions/`.
- The unsafe patterns, for the reviewer's context
  (`.github/actions/node-minify/action.yml`):

  ```yaml
  # line 102 — unpinned install at run time
          bun add @node-minify/core @node-minify/utils "@node-minify/${PACKAGE}"
  ...
  # lines 123–132 — inputs substituted into an unquoted heredoc
        run: |
          cat >> $GITHUB_STEP_SUMMARY << EOF
          ...
          | **Input** | \`${{ inputs.input }}\` |
          | **Output** | \`${{ inputs.output }}\` |
          | **Compressor** | ${{ inputs.compressor }} |
  ```

- The only reference to the directory outside itself is in
  `scripts/ci-guard-removed-compressors.sh`, lines 58–72:

  ```bash
  # 3. Bare removed-compressor names in shipped CODE and action manifests: CLI and
  #     Action source, the composite actions, and the JS action's YAML manifest.
  #     These can never legitimately name a removed compressor, so NO content filter
  #     is applied — a removed name in code or workflow YAML is always a violation.
  #     `*.yml`/`*.yaml` are scanned so a composite-action reference cannot bypass
  #     the guard. The removal detector (doctor.ts) names them by design and is the
  #     only exception.
  BARE_CODE_MATCHES=$(grep -rnE "\b($REMOVED_NAMES)\b" \
    --include="*.ts" --include="*.tsx" --include="*.mts" --include="*.cts" \
    --include="*.js" --include="*.jsx" --include="*.mjs" --include="*.cjs" \
    --include="*.yml" --include="*.yaml" \
    "${EXCLUDE_PATHS[@]}" --exclude="doctor.ts" \
    packages/cli/src/ packages/action/src/ .github/actions/ \
    packages/action/action.yml \
    2>/dev/null || true)
  ```

  Other scans in that script pass `.github/` (the parent directory, lines 47
  and 55). Those stay.

- No workflow, doc page, README or package references
  `.github/actions/node-minify` (checked with a repository-wide search on
  2026-11-13, excluding `node_modules`).

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Guard script | `bash scripts/ci-guard-removed-compressors.sh` | last line `Guard passed: no removed compressor references found.` |
| Lint | `bun run lint` | exit 0 |
| Reference search | `grep -rn "actions/node-minify" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=plans --exclude-dir=dist .` | no output |

## Scope

**In scope** (the only files you should modify or delete):
- `.github/actions/node-minify/README.md` (delete)
- `.github/actions/node-minify/action.yml` (delete)
- `.github/actions/node-minify/minify.ts` (delete)
- `scripts/ci-guard-removed-compressors.sh`
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- Root `action.yml` and everything under `packages/action/` — that is the
  supported action.
- `packages/action/action.yml` — a duplicate manifest that the maintainer's
  plan `docs/plans/2026-10-06-1442-feat-v11-minor-cleanup-plan.md` removes.
  Keep its path in the guard script.
- `.github/workflows/` and `.github/codeql/`.
- The other two scans in the guard script (lines 45–56).

No changeset is needed: the composite action is not an npm package.

## Git workflow

- Branch off `develop`: `advisor/005-remove-deprecated-composite-action`.
- Conventional commits. Suggested: one commit,
  `chore(action): remove the deprecated composite action`.
- Use `git rm` so the deletion is staged. Do NOT push or open a PR.

## Steps

### Step 1: Confirm nothing references the directory

Run the reference search from the commands table **before** changing anything.

**Verify**: the only lines printed are inside `.github/actions/node-minify/`
itself. If any other file is listed, STOP.

### Step 2: Delete the composite action

```bash
git rm -r .github/actions/node-minify
```

**Verify**: `git ls-files .github/actions` → no output, and
`test ! -e .github/actions/node-minify && echo gone` → `gone`.

### Step 3: Update the guard script

In `scripts/ci-guard-removed-compressors.sh`:

1. In the `BARE_CODE_MATCHES` command, change the path line from

   ```bash
     packages/cli/src/ packages/action/src/ .github/actions/ \
   ```

   to

   ```bash
     packages/cli/src/ packages/action/src/ \
   ```

2. Replace the comment block above it (the seven `#` lines starting with
   `# 3.`) with:

   ```bash
   # 3. Bare removed-compressor names in shipped CODE and action manifests: CLI and
   #     Action source, and the JS action's YAML manifest. These can never
   #     legitimately name a removed compressor, so NO content filter is applied.
   #     The removal detector (doctor.ts) names them by design and is the only
   #     exception.
   ```

Change nothing else in the file.

**Verify**: `bash scripts/ci-guard-removed-compressors.sh` → last line is
`Guard passed: no removed compressor references found.`
`grep -c "\.github/actions" scripts/ci-guard-removed-compressors.sh` → `0`.

### Step 4: Final checks

**Verify**: the reference search prints nothing; `bun run lint` exits 0.

## Test plan

No unit test covers this directory. The guard script run in Step 3 is the
regression check: it is also what CI runs
(`.github/workflows/test.yml`, step "Guard - no removed compressor references").

## Done criteria

- [ ] `git ls-files .github/actions` prints nothing
- [ ] `bash scripts/ci-guard-removed-compressors.sh` ends with `Guard passed: no removed compressor references found.`
- [ ] `grep -c "\.github/actions" scripts/ci-guard-removed-compressors.sh` prints `0`
- [ ] The reference search prints nothing
- [ ] `bun run lint` exits 0
- [ ] `git status --short` shows three deletions, one modified script, and `plans/README.md`
- [ ] `plans/README.md` status row updated

## STOP conditions

- Step 1 finds a reference outside `.github/actions/node-minify/`.
- `.github/actions/` contains anything other than `node-minify/`.
- The guard script fails after Step 3 for a reason unrelated to your edit
  (it passed at commit `fc5f39af`).

## Maintenance notes

- The `v11` and `v11.0.0` Git tags still contain the old directory. Anyone who
  pinned `srod/node-minify/.github/actions/node-minify@v11` keeps the old code;
  only `@main` / `@develop` references break. The maintainer stated the action
  was not released publicly, so no announcement is planned.
- Reviewer: confirm the guard script diff is limited to the path and the
  comment.
