import partytown from "@astrojs/partytown";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightLlmsTxt from "starlight-llms-txt";
import { compressorGuide, skillLink } from "./src/utils/llms.ts";
import { sidebar } from "./src/utils/sidebar.ts";

const themeColor = (scheme: "light" | "dark", content: string) => ({
    tag: "meta" as const,
    attrs: {
        name: "theme-color",
        media: `(prefers-color-scheme: ${scheme})`,
        content,
    },
});

export default defineConfig({
    site: "https://node-minify.2clics.net",
    integrations: [
        // Runs Google Analytics off the main thread. See src/components/Head.astro.
        partytown(),
        starlight({
            title: "node-minify",
            description: "Documentation for node-minify",
            favicon: "/favicon.svg",
            social: [
                {
                    icon: "github",
                    label: "GitHub",
                    href: "https://github.com/srod/node-minify",
                },
            ],
            sidebar,
            plugins: [
                starlightLlmsTxt({
                    description:
                        "Minify JavaScript, CSS, HTML, JSON and images in Node.js with one function and the compressor of your choice.",
                    details: compressorGuide,
                    optionalLinks: [skillLink],
                    customSelectors: { all: [".sl-anchor-link"] },
                    promote: [
                        "introduction",
                        "getting-started",
                        "options",
                        "cli",
                    ],
                    demote: ["guides/**"],
                    exclude: ["guides/**"],
                }),
            ],
            head: [
                themeColor("light", "#f4f6fa"),
                themeColor("dark", "#1b202d"),
            ],
            customCss: [
                "@fontsource-variable/ibm-plex-sans/wght.css",
                "@fontsource-variable/schibsted-grotesk/wght.css",
                "@fontsource/ibm-plex-mono/400.css",
                "./src/styles/theme.css",
            ],
            components: {
                Head: "./src/components/Head.astro",
                PageTitle: "./src/components/PageTitle.astro",
                SiteTitle: "./src/components/SiteTitle.astro",
            },
            expressiveCode: {
                themes: ["github-dark-default", "github-light-default"],
                defaultProps: { frame: "none" },
                styleOverrides: {
                    frames: { frameBoxShadowCssValue: "none" },
                    borderColor: "var(--line)",
                    borderRadius: "3px",
                    borderWidth: "1px",
                    codeBackground: "var(--code-bg)",
                    codeFontSize: "0.8125rem",
                    codeLineHeight: "1.65",
                    codePaddingBlock: "0.75rem",
                    codePaddingInline: "0.875rem",
                },
            },
        }),
    ],
});
