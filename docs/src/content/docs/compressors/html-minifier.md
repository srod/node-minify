---
title: "html-minifier"
description: "html-minifier for node-minify"
---

**Status:** Supported

`html-minifier` can compress only HTML files.

[https://github.com/j9t/html-minifier-next](https://github.com/j9t/html-minifier-next)

:::note
In v10, `html-minifier` was replaced with `html-minifier-next` for security reasons. The API remains the same.
:::

## Installation

```bash
npm install @node-minify/core @node-minify/html-minifier
```

## Usage

```js
import { minify } from '@node-minify/core';
import { htmlMinifier } from '@node-minify/html-minifier';

const result = await minify({
  compressor: htmlMinifier,
  input: 'foo.html',
  output: 'bar.html'
});
```

## In Memory

```js
import { minify } from '@node-minify/core';
import { htmlMinifier } from '@node-minify/html-minifier';

const html = `
<!doctype html>
<html>
    <head>
        <meta charset="utf-8">
    </head>
</html>`;

const result = await minify({
  compressor: htmlMinifier,
  content: html
});
```

## Options

```js
const result = await minify({
  compressor: htmlMinifier,
  input: 'foo.html',
  output: 'bar.html',
  options: {
    removeAttributeQuotes: true,
    collapseWhitespace: true,
    minifyJS: true,
    minifyCSS: true
  }
});
```

[Check all options](https://github.com/j9t/html-minifier-next#options-quick-reference)

### Old option names

These names still work:

| Old name | Passed on as |
| --- | --- |
| `sortClassName` | `sortClassNames` |
| `removeScriptTypeAttributes` | `removeDefaultTypeAttributes` |
| `removeStyleLinkTypeAttributes` | `removeDefaultTypeAttributes` |

If either type option is falsy (such as `false` or `null`), default `type` attributes are kept on `script`, `style` and `link` elements. If you pass both an old name and its new name, the new name wins.

These options no longer do anything and log a warning: `processConditionalComments`, `html5`, `customFragmentQuantifierLimit` and `name`.
