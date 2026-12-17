# Custom LLM files

Alongside the standard `llms.txt` and `llms-full.txt` outputs, you can generate extra, scoped LLM files with the `customLLMFiles` option. Each entry produces its own file from a subset of your docs, so you can ship targeted files like `llms-python.txt` for the Python reference or `llms-tutorials.txt` for a links-only tutorials index.

## Configure custom files

Add a `customLLMFiles` array to the plugin options. Each array item describes one output file: which docs it includes, whether it carries full content or links only, and how it's titled. The following configuration generates two files, a full-content Python reference and a links-only tutorials index:

```js
plugins: [
  [
    'docusaurus-plugin-llms',
    {
      customLLMFiles: [
        {
          filename: 'llms-python.txt',
          includePatterns: ['api/python/**/*.md', 'guides/python/*.md'],
          fullContent: true,
          title: 'Python API documentation',
          description: 'Complete reference for the Python API',
        },
        {
          filename: 'llms-tutorials.txt',
          includePatterns: ['tutorials/**/*.md'],
          fullContent: false,
          title: 'Tutorials',
          description: 'Links to every tutorial',
        },
      ],
    },
  ],
]
```

The `fullContent` flag decides the shape of each file. Set `fullContent: true` to embed the complete content of every matched doc, the way `llms-full.txt` works. Set `fullContent: false` to emit a link list instead, the way `llms.txt` works.

## Fields

Every entry in `customLLMFiles` is an object built from the fields below. The following fields are required, and the rest are optional:

- `filename` (required, string): Name of the output file, such as `llms-python.txt`. The file is written to the build output directory.
- `includePatterns` (required, string array): Glob patterns for the docs to include, such as `api/python/**/*.md`. A doc is included when it matches at least one pattern.
- `fullContent` (required, boolean): Set to `true` for full document content, or `false` for a links-only list.
- `title` (optional, string): Heading for this file. Defaults to the site title.
- `description` (optional, string): Description shown under the title. Defaults to the site description.
- `ignorePatterns` (optional, string array): Extra glob patterns to exclude. These combine with the global `ignoreFiles` option rather than replacing it.
- `orderPatterns` (optional, string array): Glob patterns that set the order of matched docs, the same way the global `includeOrder` option works. Docs are emitted in the order their patterns appear.
- `includeUnmatchedLast` (optional, boolean): Controls whether docs that match `includePatterns` but none of the `orderPatterns` are appended after the ordered docs. Defaults to `true`. Set it to `false` to drop unmatched docs from the ordered output.
- `version` (optional, string): Version string for this file, printed under the description. Overrides the global `version` option for this file only.
- `rootContent` (optional, string): Custom text inserted at the top of the file, after the title and description and before the document list or content sections.

Fields left unset fall back to their defaults: `title` and `description` inherit the site's values, `version` inherits the global `version`, and the ordering fields leave docs in their default order.

## Order and trim a custom file

Combine `includePatterns`, `ignorePatterns`, and `orderPatterns` to shape a curated file. This configuration pulls in every Markdown file, excludes advanced and internal sections, and leads with the introductory material:

```js
plugins: [
  [
    'docusaurus-plugin-llms',
    {
      customLLMFiles: [
        {
          filename: 'llms-getting-started.txt',
          includePatterns: ['**/*.md'],
          ignorePatterns: ['advanced/**/*.md', 'internal/**/*.md'],
          orderPatterns: [
            'introduction.md',
            'getting-started/*.md',
            'tutorials/basic/*.md',
          ],
          includeUnmatchedLast: true,
          fullContent: true,
          title: 'Getting started guide',
          description: 'Beginner-friendly docs with the essential concepts',
        },
      ],
    },
  ],
]
```

With `includeUnmatchedLast: true`, docs that pass the include and ignore filters but don't match any `orderPatterns` entry are appended after the ordered docs. Set it to `false` to emit only the docs named in `orderPatterns`.

## Version a custom file

Use `version` on an entry to stamp a file with its own version, overriding any global `version`. This configuration sets a global version and then overrides it per file:

```js
plugins: [
  [
    'docusaurus-plugin-llms',
    {
      version: '2.0.0',
      customLLMFiles: [
        {
          filename: 'llms-api.txt',
          includePatterns: ['**/api/**/*.md', '**/reference/**/*.md'],
          fullContent: true,
          title: 'API reference',
          description: 'Complete API reference for developers',
          version: '1.0.0',
        },
      ],
    },
  ],
]
```

The generated file prints the version under the description:

```text
# API reference

> Complete API reference for developers

Version: 1.0.0

This file contains all documentation content in a single document following the llmstxt.org standard.
```

For the full set of plugin options, including the global `version`, `ignoreFiles`, and `includeOrder` fields these entries build on, see the [configuration options reference](../reference/configuration-options).
