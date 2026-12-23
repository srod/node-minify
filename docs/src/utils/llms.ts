import {
    type Compressor,
    currentCompressors,
    docsUrl,
    FILE_TYPES,
    type FileType,
    LEGACY_COMPRESSORS,
} from "./compressors.ts";

const SITE = "https://node-minify.2clics.net";

const link = (c: Compressor) =>
    `[${c.label}](${SITE}${docsUrl(c)}) (\`${c.packageName}\`)`;

const currentLine = (type: FileType) => {
    const compressors = currentCompressors(type).map((c) =>
        c.status === "recommended" ? `${link(c)}, recommended` : link(c)
    );
    return `- ${FILE_TYPES[type].label}: ${compressors.join("; ")}`;
};

const legacyLine = (c: Compressor) =>
    c.replacement
        ? `- ${link(c)} is removed in v12. Use ${c.replacement} instead.`
        : `- ${link(c)}`;

/** The agent skill at the root of the repository. */
export const skillLink = {
    label: "Agent skill",
    url: "https://raw.githubusercontent.com/srod/node-minify/main/SKILL.md",
    description:
        "short usage guide with examples, installed with `npx skills add srod/node-minify`",
};

/** Shown at the top of llms.txt, so that assistants don't suggest legacy compressors. */
export const compressorGuide = `Install \`@node-minify/core\` and one package per compressor, then pass the compressor to \`minify()\`.

Compressors for new code:

${(Object.keys(FILE_TYPES) as FileType[]).map(currentLine).join("\n")}

Legacy compressors, not for new code:

${LEGACY_COMPRESSORS.map(legacyLine).join("\n")}`;
