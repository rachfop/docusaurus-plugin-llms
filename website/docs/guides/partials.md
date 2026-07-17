---
description: How the plugin resolves Docusaurus partials and how addMdExtension controls link formatting in llms.txt.
---

# Partials

Docusaurus lets you factor shared content into [partials](https://docusaurus.io/docs/markdown-features/react#importing-markdown): MDX files whose names start with an underscore, imported into other pages and rendered as components. The plugin handles partials so the shared text lands in your generated output exactly once, in the pages that use it. This guide covers how the plugin resolves partials and how the `addMdExtension` option controls the link format in `llms.txt`. For the full option list, see [Configuration options](../reference/configuration-options).

## How the plugin handles partials

The plugin treats a partial two ways at once: it keeps the partial file itself out of the output, and it inlines the partial's content into every page that imports it.

A file counts as a partial when its name starts with an underscore and ends in `.md` or `.mdx`, such as `_api-config.mdx`. When the plugin scans your docs directory, it skips these files, so a partial never becomes its own entry in `llms.txt` or `llms-full.txt`. A partial is a fragment meant to appear inside other pages, not a standalone document.

To make the shared text still reach the output, the plugin resolves partial imports while processing each page. For every page, it scans for import statements that pull in a partial, then replaces both the import line and the component's usage with the partial's content. It recognizes default and named imports whose path points at an underscore-prefixed `.md` or `.mdx` file:

```mdx
import ApiConfig from './_api-config.mdx';
import { ApiConfig } from './_api-config.mdx';
```

The import path is resolved relative to the importing file's directory. The plugin reads the partial, strips its frontmatter, and inlines the remaining Markdown wherever the component appears, whether the tag is self-closing (`<ApiConfig />`), empty (`<ApiConfig></ApiConfig>`), or wraps content. Imports are resolved recursively, so a partial that imports another partial is inlined all the way down, and the plugin detects circular imports and breaks the cycle rather than looping. If a partial can't be read, the plugin removes both the import line and the component usage so no broken reference is left behind.

### Example

Consider a partial file named `_api-config.mdx`:

```mdx
## API configuration

Set your API endpoint:

const API_URL = 'https://api.example.com';
```

And a page that imports it:

```mdx
---
title: Getting Started
---

# Getting started guide

import ApiConfig from './_api-config.mdx';

<ApiConfig />

Now you can make API calls...
```

When the plugin processes the page, it makes two changes:

- `_api-config.mdx` is excluded from `llms.txt`, so it never appears as its own entry.
- The `import` line and `<ApiConfig />` are replaced with the partial's content, so the "API configuration" section appears inline in the processed page.

## Control the link format with `addMdExtension`

The [llmstxt.org specification](https://llmstxt.org/) calls for links in `llms.txt` to point at the Markdown version of each page rather than its rendered HTML. The `addMdExtension` option controls whether the plugin follows that convention, and it defaults to `true`. But this option takes effect only when `generateMarkdownFiles` is also on: in `src/generator.ts` the plugin computes the effective behavior as `addMdExtension && generateMarkdownFiles`, so the `.md` suffix is appended only when per-page Markdown files actually exist. This keeps links from ever pointing at a file that wasn't generated.

With the default configuration (`generateMarkdownFiles` off), the plugin leaves links pointing at your normal Docusaurus routes and does not append `.md`, regardless of the `addMdExtension` value. A page served at `https://example.com/docs/getting-started/` produces this link:

```markdown
- [Getting started](https://example.com/docs/getting-started/)
```

When you enable `generateMarkdownFiles: true` and leave `addMdExtension` at its default of `true`, the links point at the generated `.md` files instead:

```markdown
- [Getting started](https://example.com/docs/getting-started.md)
```

To generate per-page Markdown files but keep directory-style links, set `addMdExtension` to `false` in the array form of the plugin config:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        generateMarkdownFiles: true,
        addMdExtension: false,
      },
    ],
  ],
};
```

With the option off, the same page yields a link to its rendered route even though the Markdown files exist:

```markdown
- [Getting started](https://example.com/docs/getting-started/)
```

This matches the behavior described in [Output files](./output-files).
