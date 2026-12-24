---
title: "jsonminify"
description: "jsonminify for node-minify"
---

**Status:** Supported

`jsonminify` can compress only JSON files. It removes whitespace and comments (`//` and `/* */`).

## Installation

```bash
npm install @node-minify/core @node-minify/jsonminify
```

## Usage

```js
import { minify } from '@node-minify/core';
import { jsonMinify } from '@node-minify/jsonminify';

const result = await minify({
  compressor: jsonMinify,
  input: 'foo.json',
  output: 'bar.json'
});
```

## In Memory

```js
import { minify } from '@node-minify/core';
import { jsonMinify } from '@node-minify/jsonminify';

const json = `
{
  "name": "test",
  "version": "1.0.0"
}`;

const result = await minify({
  compressor: jsonMinify,
  content: json
});
```
