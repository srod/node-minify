import { buildArgs, toBuildArgsOptions } from "./buildArgs.ts";
import {
    COMPRESSOR_REGISTRY,
    getCompressorEntry,
    getCompressorsByStatus,
} from "./compressor-registry.ts";
import {
    getKnownExportName,
    isBuiltInCompressor,
    isLocalPath,
    resolveCompressor,
    tryResolveBuiltIn,
    tryResolveLocalFile,
    tryResolveNpmPackage,
} from "./compressor-resolver.ts";
import { compressSingleFile } from "./compressSingleFile.ts";
import { deleteFile } from "./deleteFile.ts";
import { resetDeprecationWarnings, warnDeprecation } from "./deprecation.ts";
import { ensureStringContent } from "./ensureStringContent.ts";
import { FileOperationError, ValidationError } from "./error.ts";
import { validateMinifyResult, wrapMinificationError } from "./errors.ts";
import {
    getContentFromFiles,
    getContentFromFilesAsync,
} from "./getContentFromFiles.ts";
import {
    getFilesizeBrotliInBytes,
    getFilesizeBrotliRaw,
} from "./getFilesizeBrotliInBytes.ts";
import {
    getFilesizeGzippedInBytes,
    getFilesizeGzippedRaw,
} from "./getFilesizeGzippedInBytes.ts";
import { getFilesizeInBytes } from "./getFilesizeInBytes.ts";
import { isImageFile } from "./isImageFile.ts";
import { isValidFile, isValidFileAsync } from "./isValidFile.ts";
import { prettyBytes } from "./prettyBytes.ts";
import { readFile, readFileAsync } from "./readFile.ts";
import { run } from "./run.ts";
import { setFileNameMin } from "./setFileNameMin.ts";
import { setPublicFolder } from "./setPublicFolder.ts";
import {
    appendInlineSourceMap,
    appendSourceMap,
    extractSourceMapOption,
    getSourceMapBoolean,
    isInlineSourceMap,
} from "./sourceMap.ts";
import type { BuildArgsOptions } from "./types.ts";
import type { WildcardOptions } from "./wildcards.ts";
import { DEFAULT_IGNORES, wildcards } from "./wildcards.ts";
import { writeFile, writeFileAsync } from "./writeFile.ts";

export {
    appendInlineSourceMap,
    appendSourceMap,
    buildArgs,
    COMPRESSOR_REGISTRY,
    compressSingleFile,
    DEFAULT_IGNORES,
    deleteFile,
    ensureStringContent,
    extractSourceMapOption,
    FileOperationError,
    getCompressorsByStatus,
    getCompressorEntry,
    getContentFromFiles,
    getContentFromFilesAsync,
    getFilesizeBrotliInBytes,
    getFilesizeBrotliRaw,
    getFilesizeGzippedInBytes,
    getFilesizeGzippedRaw,
    getFilesizeInBytes,
    getKnownExportName,
    getSourceMapBoolean,
    isBuiltInCompressor,
    isImageFile,
    isInlineSourceMap,
    isLocalPath,
    isValidFile,
    isValidFileAsync,
    prettyBytes,
    readFile,
    readFileAsync,
    resetDeprecationWarnings,
    resolveCompressor,
    run,
    setFileNameMin,
    setPublicFolder,
    toBuildArgsOptions,
    tryResolveBuiltIn,
    tryResolveLocalFile,
    tryResolveNpmPackage,
    ValidationError,
    validateMinifyResult,
    warnDeprecation,
    wildcards,
    wrapMinificationError,
    writeFile,
    writeFileAsync,
};

export type { BuildArgsOptions };
export type {
    CompressorEntry,
    CompressorName,
    CompressorStatus,
} from "./compressor-registry.ts";
export type { CompressorResolution } from "./compressor-resolver.ts";
export type { WildcardOptions };
