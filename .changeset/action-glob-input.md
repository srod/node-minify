---
"@node-minify/action": patch
---

Fix the GitHub Action failing with `ENOENT: no such file or directory` when `input` is a glob pattern such as `src/**/*.js`. The action now bundles every matching file into `output`, and `benchmark` measures that same bundle. If `output` matches the pattern too, it is left out of the bundle.
