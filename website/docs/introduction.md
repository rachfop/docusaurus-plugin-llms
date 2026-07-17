---
slug: /
---

# Introduction

`docusaurus-plugin-llms` generates LLM-friendly versions of your Docusaurus content during the build, so language models can read your documentation as clean, structured text instead of scraping rendered HTML.

The plugin follows the [llmstxt.org](https://llmstxt.org/) standard, a convention for publishing an `llms.txt` file at the root of a site. Just as `robots.txt` tells crawlers what to index and `sitemap.xml` lists a site's pages, `llms.txt` gives models a curated, plain-text entry point to your content. This plugin produces that file for you from the docs you already write.

## What the plugin generates

The plugin runs as part of `docusaurus build` and scans the Markdown in your docs directory. From that content it can produce three kinds of output:

- `llms.txt` is a link index. It lists your pages as titled, descriptioned links so a model can see what exists and fetch only the pages it needs. This is the file the llmstxt.org standard defines.
- `llms-full.txt` inlines the content of every page into a single file. A model that wants your entire documentation in one request reads this instead of following links.
- Individual Markdown files are optional per-page exports that the plugin writes alongside your build and links to from `llms.txt`, so each page has a stable plain-text URL. This is off by default and enabled with `generateMarkdownFiles`.

You can generate any combination of these. `llms.txt` and `llms-full.txt` are both on by default; the per-page Markdown files are opt-in.

## Features

The plugin works with no configuration and exposes options for the cases where you need more control:

- Integrates with Docusaurus as a standard plugin and works out of the box with zero configuration.
- Generates `llms.txt` with titled section links and `llms-full.txt` with all content inlined.
- Controls document order so generated files follow the sequence you choose.
- Transforms paths to customize how page URLs are constructed.
- Includes blog posts alongside docs when you opt in.
- Emits custom LLM files scoped to specific sections of your documentation.
- Cleans HTML and normalizes content for reliable model consumption.
- Removes import statements and duplicate headings for cleaner output.
- Rewrites relative image paths to absolute build-output URLs so models can resolve them.
- Reports statistics about the documentation it generated.

## Next steps

- Install the plugin and generate your first `llms.txt` in [Getting started](./getting-started).
- See every option and its default in the [Configuration options](./reference/configuration-options) reference.
