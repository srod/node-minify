---
"@node-minify/action": patch
---

Fix the GitHub Action failing with `ENOENT: no such file or directory` when `input` is a glob pattern such as `src/**/*.js`. The action now joins every matching file, in the order of their paths, into `output`, and `benchmark` measures the same content. If `output` matches the pattern too, it is left out.
