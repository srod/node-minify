---
"@node-minify/swc": patch
---

Files with `import` or `export` now work with default options. swc detects whether the source is a module or a script, and `options.module` still overrides it.
