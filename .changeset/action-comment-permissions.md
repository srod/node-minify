---
"@node-minify/action": patch
---

When the PR comment can't be posted because the token is read-only, the warning now names the permissions the job needs: `contents: read` and `pull-requests: write`. Other failures no longer blame a read-only token. The PR comment example in the README now includes these permissions.
