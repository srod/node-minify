---
"@node-minify/esbuild": patch
"@node-minify/lightningcss": patch
"@node-minify/oxc": patch
"@node-minify/swc": patch
"@node-minify/utils": patch
---

Link external source maps in esbuild, lightningcss, oxc and swc output when `sourceMap.url` is set, omitting comments when multiple outputs share one map file.
