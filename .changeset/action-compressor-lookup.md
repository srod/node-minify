---
"@node-minify/utils": patch
"@node-minify/action": patch
---

Fix the GitHub Action failing with `Could not resolve compressor 'terser'. Is it installed?` when the compressor is installed in your repository.

A compressor package that can't be found next to node-minify itself is now also looked up from the working directory. This also lets a globally installed CLI use a compressor package installed in your project.

When `@node-minify/terser` is missing but the `terser` package itself is installed, `terser` is now reported as not installed, where the raw package was loaded as a compressor before. The same goes for every built-in compressor.
