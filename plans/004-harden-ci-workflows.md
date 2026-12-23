# Plan 004: CI workflows run with least privilege, pinned third-party actions, and CodeQL on `develop`

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat fc5f39af..HEAD -- .github/workflows renovate.json`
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

Three gaps in `.github/workflows/`:

1. `test-action.yml` is the only workflow with no `permissions:` block. It runs
   on `pull_request`, installs dependencies and builds PR code, so that code
   runs with whatever default token permissions the repository has.
2. CodeQL only runs for pushes and pull requests to `main`. Every pull request
   in this repo targets `develop`, so no pull request is ever scanned.
3. Four third-party actions are referenced by a movable tag or branch. Two of
   them run in jobs that can publish to npm or move release tags. If one of
   those tags is repointed upstream, that code runs with this repo's publishing
   rights.

## Current state

### 1. `test-action.yml`

Lines 1–20:

```yaml
name: Test node-minify Action

on:
  push:
    branches: [main, develop, feature/github-action-package]
    paths:
      - "packages/action/**"
      - "action.yml"
      - ".github/workflows/test-action.yml"
  pull_request:
    paths:
      - "packages/action/**"
      - "action.yml"
      - ".github/workflows/test-action.yml"
  workflow_dispatch:

jobs:
  build-action:
    name: Build Action
    runs-on: ubuntu-latest
```

No job in this file passes a `github-token` input or enables
`report-pr-comment`, so read access is enough. The sibling `test.yml` shows the
convention (lines 1–4):

```yaml
name: Test

permissions:
  contents: read
```

### 2. `codeql.yml`

Lines 3–9:

```yaml
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 6 * * 1'
```

### 3. Third-party actions on movable refs

| Action | Where (file:line) | Ref today |
|---|---|---|
| `oven-sh/setup-bun` | `test.yml:27`, `test-action.yml:25`, `codeql.yml:30`, `publish.yml:30`, `release-action.yml:56` | `@v2` |
| `softprops/action-gh-release` | `release-action.yml:153` | `@v2` |
| `codecov/codecov-action` | `test.yml:63` | `@v5` |
| `changesets/action` | `publish.yml:47` | `@v1` |

Commit each ref pointed to on 2026-11-13 (resolved with `git ls-remote`):

| Action | Commit SHA | Same commit as tag |
|---|---|---|
| `oven-sh/setup-bun` | `0c5077e51419868618aeaa5fe8019c62421857d6` | `v2.2.0` |
| `softprops/action-gh-release` | `3bb12739c298aeb8a4eeaf626c5b8d85266b0e65` | `v2.6.2` |
| `codecov/codecov-action` | `0fb7174895f61a3b6b78fc075e0cd60383518dac` | `v5.5.5` |
| `changesets/action` | `a45c4d594aa4e2c509dc14a9f2b3b67ba3780d0d` | `v1.9.0` (`v1` is a branch, not a tag) |

### 4. Renovate

`renovate.json` today:

```json
{
    "$schema": "https://docs.renovatebot.com/renovate-schema.json",
    "extends": ["config:recommended"],
    "baseBranchPatterns": ["develop"],
    ...
```

Renovate is active on this repo (the recent `chore(deps): …` commits are its
pull requests). Its preset `helpers:pinGitHubActionDigests` keeps SHA-pinned
actions up to date and maintains the `# vX.Y.Z` comment.

## Commands you will need

Run all from the repo root.

| Purpose | Command | Expected on success |
|---|---|---|
| Workflows still parse | `node -e 'const y=require("yaml"),fs=require("fs");for(const f of fs.readdirSync(".github/workflows"))y.parse(fs.readFileSync(".github/workflows/"+f,"utf8"));console.log("ok")'` | prints `ok` |
| `renovate.json` still parses | `node -e 'JSON.parse(require("fs").readFileSync("renovate.json","utf8"));console.log("ok")'` | prints `ok` |
| Re-check a SHA | `git ls-remote https://github.com/oven-sh/setup-bun.git 'refs/tags/v2.2.0*'` | one of the printed lines starts with the SHA in the table |

`actionlint` is not a gate here: it already reports 23 unrelated shellcheck
notes on these files.

## Scope

**In scope** (the only files you should modify):
- `.github/workflows/test-action.yml`
- `.github/workflows/codeql.yml`
- `.github/workflows/test.yml`
- `.github/workflows/publish.yml`
- `.github/workflows/release-action.yml`
- `renovate.json`
- `plans/README.md` (status row only)

**Out of scope** (do NOT touch):
- `node-version: "20"` in `test-action.yml` and the `actions/checkout@v4` /
  `actions/setup-node@v4` majors — the maintainer's patch plan
  (`docs/plans/2026-10-06-1442-fix-v11-patch-fixes-plan.md`, requirement R8)
  owns the Node version there.
- Actions published by GitHub itself (`actions/*`, `github/codeql-action/*`):
  leave them on their version tags.
- The existing `permissions:` blocks in `test.yml`, `codeql.yml`, `publish.yml`
  and `release-action.yml`.
- Any `run:` script, job, step order or trigger other than the ones named in
  the steps below.
- `.github/actions/` (plan 005 deletes it).

No changeset is needed: nothing published changes.

## Git workflow

- Branch off `develop`: `advisor/004-harden-ci-workflows`.
- Conventional commits, one per step. Suggested:
  `ci: restrict test-action workflow token to read-only`,
  `ci: run CodeQL on develop`,
  `ci: pin third-party actions to commit SHAs`.
- Do NOT push or open a PR. These changes only take effect once pushed, and the
  maintainer decides when.

## Steps

### Step 1: Add a read-only `permissions:` block to `test-action.yml`

Insert between the `name:` line and the `on:` line, matching `test.yml`:

```yaml
name: Test node-minify Action

permissions:
  contents: read

on:
```

**Verify**: `grep -n -A1 "^permissions:" .github/workflows/test-action.yml`
→ prints `permissions:` followed by `  contents: read`. The parse command
prints `ok`.

### Step 2: Run CodeQL on `develop`

In `.github/workflows/codeql.yml`, change both branch lists:

```yaml
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]
```

Leave `schedule` unchanged.

**Verify**: `grep -c "branches: \[main, develop\]" .github/workflows/codeql.yml`
→ `2`. The parse command prints `ok`.

### Step 3: Pin the four third-party actions

First re-check each SHA still exists upstream with the `git ls-remote` command
from the table above (swap the repository and tag). The command can print two
lines per tag; the SHA from the table may be on the line that ends with `^{}`
(this is the case for `codecov/codecov-action` and `changesets/action`). A
match on either line is a pass. If you have no network access, STOP.

Then replace every occurrence, keeping indentation and any `with:` block:

| Find | Replace with |
|---|---|
| `oven-sh/setup-bun@v2` | `oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0` |
| `softprops/action-gh-release@v2` | `softprops/action-gh-release@3bb12739c298aeb8a4eeaf626c5b8d85266b0e65 # v2.6.2` |
| `codecov/codecov-action@v5` | `codecov/codecov-action@0fb7174895f61a3b6b78fc075e0cd60383518dac # v5.5.5` |
| `changesets/action@v1` | `changesets/action@a45c4d594aa4e2c509dc14a9f2b3b67ba3780d0d # v1.9.0` |

Expected number of replacements: 5, 1, 1, 1.

**Verify**:
- `grep -rnE "uses: (oven-sh|softprops|codecov|changesets)/[^@]+@v[0-9]" .github/workflows` → no output.
- `grep -rcE "uses: (oven-sh|softprops|codecov|changesets)/[^@]+@[0-9a-f]{40} # v" .github/workflows | awk -F: '{s+=$2} END {print s}'` → `8`.
- The parse command prints `ok`.

### Step 4: Let Renovate maintain the pins

In `renovate.json`, change the `extends` line to:

```json
    "extends": ["config:recommended", "helpers:pinGitHubActionDigests"],
```

Note for the reviewer, not an action for you: this preset will also make
Renovate open a pull request that pins the GitHub-owned actions left on tags.

**Verify**: the `renovate.json` parse command prints `ok`, and
`grep -c "helpers:pinGitHubActionDigests" renovate.json` → `1`.

## Test plan

No automated test exists for workflow files. Verification is the grep and
parse commands in each step. The real check happens when the maintainer pushes
the branch and the five workflows run.

## Done criteria

- [ ] All four step verifications pass
- [ ] `git diff --stat fc5f39af` lists only the six in-scope files plus `plans/README.md`
- [ ] `git diff fc5f39af -- .github/workflows | grep -E "^[-+]" | grep -vE "^(\+\+\+|---)" | grep -cE "node-version|actions/checkout|actions/setup-node"` → `0`
- [ ] `plans/README.md` status row updated

## STOP conditions

- A `git ls-remote` check in Step 3 prints no line starting with the SHA from
  the table for that tag (for `changesets/action`, check `refs/tags/v1.9.0*`).
- The number of replacements in Step 3 differs from 5, 1, 1, 1.
- `test-action.yml` already has a top-level `permissions:` block.
- You find a job in `test-action.yml` that sets `github-token` or
  `report-pr-comment: true`; it would need more than read access.

## Maintenance notes

- When the pinned SHA for `changesets/action` or `softprops/action-gh-release`
  changes in a Renovate pull request, review that pull request by hand: those
  two run in the release jobs.
- Reviewer: after the first push, confirm the `Test node-minify Action`
  workflow still passes with the read-only token and that CodeQL appears as a
  check on a pull request to `develop`.
- Not done here on purpose: `release-action.yml` interpolates
  `${{ steps.version.outputs.version }}` inside `run:` scripts. The value comes
  from a release tag the maintainer creates, so it was left alone.
