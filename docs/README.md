# node-minify docs

The source of [node-minify.2clics.net](https://node-minify.2clics.net), built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

From this folder, after `bun install` at the root of the repo:

| Command           | Action                                           |
| ----------------- | ------------------------------------------------ |
| `bun run dev`     | Start the dev server at `localhost:4321`         |
| `bun run build`   | Build the site to `dist/`                        |
| `bun run preview` | Build, then serve it with the production headers |

Search only works in a build, not in the dev server.

Pages are Markdown files in `src/content/docs/`. The sizes and times on the home page and the compressor pages come from [`benchmark/`](./benchmark/README.md).
