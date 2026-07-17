# How it works

`docusaurus-plugin-llms` runs as a single stage at the end of your Docusaurus build, reads your Markdown source files, and writes LLM-friendly output alongside the rest of your site. This page traces that pipeline step by step, grounded in the plugin's source, so you can reason about what gets generated and debug or extend it. For the options that control each behavior, see [Configuration options](./configuration-options).

## The build lifecycle hook

The plugin does all of its work inside Docusaurus's [`postBuild`](https://docusaurus.io/docs/api/plugin-methods/lifecycle-apis#postBuild) lifecycle hook, defined in `src/index.ts`. Because `postBuild` fires only after a production build finishes, the plugin runs during `docusaurus build` (for example, `npm run build`) and not during `docusaurus start`, the development server. If you don't see output while developing, that's why: run a full build.

Running inside `postBuild` also gives the plugin two things it needs. It receives `props.routesPaths`, the list of routes Docusaurus actually resolved, which the plugin uses to match each source file to its real published URL. And it has access to the finished build output directory (`outDir`), where it reads generated image assets and writes its own files.

## The pipeline

When `postBuild` runs, the plugin's `postBuild` function executes these steps in order:

1. **Read the resolved routes**. When Docusaurus passes `props.routesPaths` (Docusaurus 3 and later), the plugin stores it for URL resolution. If it's absent, URL resolution falls back to constructing URLs from file paths.
2. **Build the image asset map (optional)**. When `rewriteImageUrls` is enabled, the plugin scans `outDir` with `buildImageAssetMap` to index the built image files by basename, so relative image references can later be rewritten to absolute URLs.
3. **Collect document files**. `collectDocFiles` walks each configured docs section (and the blog, when `includeBlog` is on) and returns the list of source Markdown files.
4. **Generate the standard files**. `generateStandardLLMFiles` processes the collected files and writes `llms.txt` and `llms-full.txt`.
5. **Generate custom files**. `generateCustomLLMFiles` processes the collected files once per custom-file configuration and writes each result.
6. **Report statistics**. The plugin logs the total number of documents processed.

If no files are collected in step 3, the plugin logs a warning and stops. Any error thrown during generation is caught and logged rather than failing the build.

The next sections describe collection, processing, and generation in more detail.

## Collecting document files

`collectDocFiles` (in `src/generator.ts`) builds the raw list of source files. It iterates over the docs sections normalized from your `docsDir` option — a single directory by default, or several when you configure multiple sections. For each section, it reads every Markdown file under that directory with `readMarkdownFiles`, applying your `ignoreFiles` patterns as it goes.

When `includeBlog` is enabled, `collectDocFiles` also reads the site's `blog` directory the same way and appends those files. The result is a flat list of file paths that feeds both the standard and custom generators.

At this stage the plugin has only paths — no file has been read for content yet. Ordering, filtering, and parsing all happen during processing, which is why they can differ between outputs.

## Processing files

Both generators route their file lists through `processFilesWithPatterns` (in `src/processor.ts`), which turns paths into processed documents. It's important that this runs per output, not once globally: each output applies its own include patterns, ignore patterns, and ordering to the shared file list. `processFilesWithPatterns` performs these steps:

1. **Filter by include patterns**. For the standard files, no include patterns are passed, so every collected file is kept. Custom files keep only the files matching their `includePatterns`.
2. **Apply ignore patterns**. Files matching the ignore patterns (the global `ignoreFiles` plus any per-file `ignorePatterns`) are dropped.
3. **Order the files**. When order patterns are supplied, files are emitted in the order their patterns appear; files matching no pattern are appended at the end when `includeUnmatchedLast` is true, and otherwise omitted. With no order patterns, files keep their collected order.
4. **Parse each file in parallel**. Each remaining file is read and parsed concurrently through `processMarkdownFile`.

For each file, `processMarkdownFile` parses front matter with `gray-matter` and skips any file marked `draft`. It then resolves partial imports, resolves the file's URL, extracts the title and description, and cleans the content:

- **URL resolution**: `resolveDocumentUrl` strips the docs directory prefix and extension to form a path "tail," then finds the resolved route that ends with that tail — an approach that handles version prefixes, custom `baseUrl`, and `routeBasePath` without special-casing them. It also retries using a file's front matter `slug` or `id` when those differ from the filename. When no route matches (or `routesPaths` wasn't provided), the plugin constructs a URL from the file path and applies any `pathTransformation` you configured.
- **Title and description**: The title comes from front matter or the first heading. The description comes from the front matter `description`, or failing that the first non-heading paragraph, or failing that the first heading's text.
- **Content cleaning**: `cleanMarkdownContent` strips or normalizes content according to `excludeImports` and `removeDuplicateHeadings`. When the image asset map is present, relative image URLs are rewritten to absolute ones.

The output of this stage is an array of document objects, each carrying a title, URL, description, cleaned content, and front matter.

## Generating output files

With processed documents in hand, `generateLLMFile` assembles the text output. It runs in one of two modes:

- **Links only** (`llms.txt`) — produces a table of contents where each document is a Markdown link with its description. When your documents belong to multiple labeled sections, the links are grouped under `##` section headings; otherwise they appear under a single "Table of Contents" heading.
- **Full content** (`llms-full.txt`) — inlines every document's cleaned content under a unique `##` heading, joined by horizontal rules. Documents are processed in batches (`processingBatchSize`) to limit memory use on large sites, and repeated headings are de-duplicated so each section heading is unique.

Both modes prepend the file's title, description, optional version line, and root content before the body, following the [llmstxt.org](https://llmstxt.org/) standard.

When `generateMarkdownFiles` is enabled, `generateIndividualMarkdownFiles` runs before the text files are written and emits one cleaned `.md` file per document into `outDir`. It derives each file's path from the resolved URL (honoring `preserveDirectoryStructure`, front matter `slug`/`id`, and path-length limits) and returns updated documents whose URLs point at the new files. Only when these per-page files are generated does the plugin append `.md` to the links in `llms.txt`, so links never point at files that don't exist.

Custom files follow the same generation path through `generateCustomLLMFiles`, but each one uses its own filename, title, description, patterns, and full-content setting.

## Where to go next

- To turn individual behaviors on or off, see [Configuration options](./configuration-options).
- For the output files and how to name them, see [Output files](../guides/output-files).
- For selecting and ordering documents, see [Selecting and ordering documents](../guides/selecting-and-ordering).
- For custom files, see [Custom LLM files](../guides/custom-llm-files).
- For content cleaning, see [Content cleaning](../guides/content-cleaning).
