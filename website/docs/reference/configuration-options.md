# Configuration options

This page lists every option `docusaurus-plugin-llms` accepts, with its type, default, and a link to the guide that covers it in depth.

## Plugin options

Pass these options to the plugin in your `docusaurus.config.js`:

| Option | Type | Default | Description | Guide |
| --- | --- | --- | --- | --- |
| `generateLLMsTxt` | `boolean` | `true` | Generate the `llms.txt` links file. | [Output files](../guides/output-files) |
| `generateLLMsFullTxt` | `boolean` | `true` | Generate the `llms-full.txt` full-content file. | [Output files](../guides/output-files) |
| `docsDir` | `string \| DocsSection[]` | `'docs'` | Base directory for docs, or an array of section objects for multiple sources. | [Sections and blog](../guides/sections-and-blog) |
| `ignoreFiles` | `string[]` | `[]` | Glob patterns for files to exclude. | [Selecting and ordering](../guides/selecting-and-ordering) |
| `title` | `string` | Site title | Custom title used in generated files. | [Getting started](../getting-started) |
| `description` | `string` | Site tagline | Custom description used in generated files. | [Getting started](../getting-started) |
| `llmsTxtFilename` | `string` | `'llms.txt'` | Output filename for the links file. | [Output files](../guides/output-files) |
| `llmsFullTxtFilename` | `string` | `'llms-full.txt'` | Output filename for the full-content file. | [Output files](../guides/output-files) |
| `includeBlog` | `boolean` | `false` | Include blog content in the generated files. | [Sections and blog](../guides/sections-and-blog) |
| `pathTransformation` | `{ ignorePaths?: string[]; addPaths?: string[] }` | none | Remove or prepend path segments when constructing URLs. | [Selecting and ordering](../guides/selecting-and-ordering) |
| `includeOrder` | `string[]` | `[]` | Glob patterns that set the processing order of files. | [Selecting and ordering](../guides/selecting-and-ordering) |
| `includeUnmatchedLast` | `boolean` | `true` | Append files that match no `includeOrder` pattern at the end. | [Selecting and ordering](../guides/selecting-and-ordering) |
| `customLLMFiles` | `CustomLLMFile[]` | `[]` | Additional custom output files with their own include rules. | [Custom LLM files](../guides/custom-llm-files) |
| `version` | `string` | none | Global version string for all generated files. | [Custom LLM files](../guides/custom-llm-files) |
| `excludeImports` | `boolean` | `false` | Strip import statements from generated content. | [Content cleaning](../guides/content-cleaning) |
| `removeDuplicateHeadings` | `boolean` | `false` | Remove body text that duplicates a heading. | [Content cleaning](../guides/content-cleaning) |
| `generateMarkdownFiles` | `boolean` | `false` | Emit individual Markdown files and link to them from `llms.txt`. | [Output files](../guides/output-files) |
| `keepFrontMatter` | `string[]` | `[]` | Front matter keys to preserve in generated Markdown files. | [Root content and front matter](../guides/root-content-and-frontmatter) |
| `rootContent` | `string` | none | Content inserted at the root of `llms.txt`, after the title and description. | [Root content and front matter](../guides/root-content-and-frontmatter) |
| `fullRootContent` | `string` | none | Content inserted at the root of `llms-full.txt`, after the title and description. | [Root content and front matter](../guides/root-content-and-frontmatter) |
| `preserveDirectoryStructure` | `boolean` | `true` | Mirror the source directory structure in generated Markdown files. | [Output files](../guides/output-files) |
| `processingBatchSize` | `number` | `100` | Number of documents processed per batch to limit memory use. | [Large sites](../guides/large-sites) |
| `addMdExtension` | `boolean` | `true` | Append `.md` to link URLs in `llms.txt` per the llmstxt.org spec. | [Output files](../guides/output-files) |
| `logLevel` | `'quiet' \| 'normal' \| 'verbose'` | `'normal'` | Verbosity of plugin logging. | [Large sites](../guides/large-sites) |
| `warnOnIgnoredFiles` | `boolean` | `false` | Warn about files skipped for a missing or unsupported extension. | [Large sites](../guides/large-sites) |
| `rewriteImageUrls` | `boolean` | `false` | Rewrite relative image URLs to absolute build-output URLs. | [Image URL rewriting](../guides/image-url-rewriting) |
| `useRelativeUrls` | `boolean` | `false` | Emit origin-relative URLs (path plus `baseUrl`) instead of absolute ones. | [Selecting and ordering](../guides/selecting-and-ordering) |

## `CustomLLMFile`

Each entry in `customLLMFiles` describes one additional output file:

| Option | Type | Default | Description | Guide |
| --- | --- | --- | --- | --- |
| `filename` | `string` | required | Name of the output file, such as `llms-python.txt`. | [Custom LLM files](../guides/custom-llm-files) |
| `includePatterns` | `string[]` | required | Glob patterns for the files to include. | [Custom LLM files](../guides/custom-llm-files) |
| `fullContent` | `boolean` | required | Include full content (`true`) or links only (`false`). | [Custom LLM files](../guides/custom-llm-files) |
| `title` | `string` | Site title | Custom title for this file. | [Custom LLM files](../guides/custom-llm-files) |
| `description` | `string` | Site description | Custom description for this file. | [Custom LLM files](../guides/custom-llm-files) |
| `ignorePatterns` | `string[]` | none | Extra exclude patterns, combined with the global `ignoreFiles`. | [Custom LLM files](../guides/custom-llm-files) |
| `orderPatterns` | `string[]` | none | Glob patterns that set file ordering, like `includeOrder`. | [Custom LLM files](../guides/custom-llm-files) |
| `includeUnmatchedLast` | `boolean` | `true` | Append files that match no `orderPatterns` pattern at the end. | [Custom LLM files](../guides/custom-llm-files) |
| `version` | `string` | none | Version string for this file. | [Custom LLM files](../guides/custom-llm-files) |
| `rootContent` | `string` | none | Content inserted at the root level, after the title and description. | [Custom LLM files](../guides/custom-llm-files) |

## `DocsSection`

When `docsDir` is an array, each entry describes one documentation source:

| Option | Type | Default | Description | Guide |
| --- | --- | --- | --- | --- |
| `path` | `string` | required | Filesystem path relative to the site directory, such as `docs` or `api`. | [Sections and blog](../guides/sections-and-blog) |
| `routeBasePath` | `string` | required | The Docusaurus `routeBasePath` for this section. | [Sections and blog](../guides/sections-and-blog) |
| `label` | `string` | none | Human-readable heading shown for the section in `llms.txt`. | [Sections and blog](../guides/sections-and-blog) |
