---
"@node-minify/cli": patch
---

`node-minify benchmark` now exits with 1 when every compressor fails. It still prints the report, and it still exits with 0 when at least one compressor succeeds.
