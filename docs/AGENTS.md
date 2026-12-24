# docs/AGENTS.md

Astro + Starlight documentation site for node-minify. **Separate from main monorepo build.**

## Commands

```bash
bun run dev      # Local dev server at localhost:4321 (search needs a build)
bun run build    # Production build to ./dist/
bun run preview  # Build, then serve with the headers from public/_headers
```

## Structure

```
docs/
├── astro.config.ts     # Starlight configuration
├── benchmark/          # Measures the published packages (own lockfile, not in the workspace)
├── public/             # Static assets and _headers
└── src/
    ├── content/docs/   # Markdown pages (compressors/, guides/)
    ├── pages/index.astro   # Home page: Race + CompareTable
    ├── components/     # Home page parts and Starlight overrides (Head, PageTitle, SiteTitle)
    ├── utils/          # Compressor list, benchmark numbers, sidebar
    ├── data/benchmark.json # Written by benchmark/run.ts, never by hand
    └── styles/theme.css
```

## Content

- **Add page**: Create `.md` in `src/content/docs/{section}/` with `title` and `description`, then add it to `src/utils/sidebar.ts`
- **Add compressor**: Add its page in `compressors/` and its name to `FILE_TYPES` in `src/utils/compressors.ts` (or to `WITHOUT_FILE_TYPE` if it doesn't minify anything, like `no-compress`). The build fails if a compressor from the registry is missing there or has no page. To show its numbers, add it to `benchmark/run.ts`
- **Status, v12 replacement, package and export names**: Read from `COMPRESSOR_REGISTRY` in `packages/utils/src/compressor-registry.ts`. Don't repeat them in `src/utils/`
- **llms.txt**: Built from the pages. Its compressor list is in `src/utils/llms.ts`. When a status changes, also update the table in the root `SKILL.md`
- **Sizes and times**: Follow `benchmark/README.md` after a release

## Code Style

- **Components**: `.astro` files with plain `<script>` for behavior. No UI framework
- **Biome overrides**: Relaxed rules for `.astro` files (unused imports allowed)
- **CSS**: Use the variables from `src/styles/theme.css`, and check both themes

## Deploy

Cloudflare Pages deploys `main` to the live site and `develop` to a preview. Headers in `public/_headers`. Search needs `'wasm-unsafe-eval'` in the CSP.
