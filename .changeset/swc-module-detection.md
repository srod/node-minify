---
"@node-minify/swc": patch
---

Files with `import`, `export` or top-level `await` now work without `module: true`. A file that can't be read as a script is now read as a module. The output for scripts doesn't change, and nothing is retried when you set `options.module`.
