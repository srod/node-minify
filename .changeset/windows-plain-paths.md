---
"@node-minify/utils": patch
---

Fix `ENOENT` on Windows when `input` is an array of plain paths and one of them contains brackets, such as `app (1)/a.js` or `[id].js`. The paths were escaped as if they were glob patterns.
