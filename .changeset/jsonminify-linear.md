---
"@node-minify/jsonminify": patch
---

Large JSON files are now minified in time that grows in line with their size, instead of about four times as long for twice the size. The package has its own small minifier and no longer depends on `jsonminify`. A comment on the last line and spaces at the end of the file are now removed, and a file that holds only a number, `true`, `false` or `null` no longer comes out empty.
