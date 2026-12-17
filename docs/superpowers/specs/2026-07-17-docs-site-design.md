# Design: documentation site for docusaurus-plugin-llms

Date: 2026-07-17
Status: proposed

## Problem

All documentation for `docusaurus-plugin-llms` (v0.4.5) lives in a single
1,233-line / 42 KB `README.md`. It mixes install steps, per-feature guides,
a full options reference, worked examples, and internals in one scroll. This
is hard to navigate, hard to link into, and hard to keep current. We want a
structured documentation site hosted on GitHub Pages.

## Decisions (locked)

- **Framework**: Docusaurus, and the site enables `docusaurus-plugin-llms`
  itself so each build emits live `llms.txt` / `llms-full.txt`; the site is its
  own working demo (dogfooding).
- **README**: slimmed to a landing page (intro, install, quick start, link to
  the site). Full content moves to the site.
- **Deploy**: GitHub Actions workflow to GitHub Pages on push to `main`.

## Defaults chosen (open for review)

- **Layout**: the Docusaurus site lives in `website/` inside the repo, isolated
  from `src/` and `lib/`. Rationale: standard Docusaurus convention, keeps the
  publishing toolchain out of the package build, and is required anyway to wire
  the plugin into the site.
- **IA granularity**: one guide page per feature (see below) rather than a few
  long pages, so each URL is a linkable, single-topic reference.

## Architecture

A self-contained Docusaurus site under `website/`:

- Docs-only (`docs` at the site root; blog disabled).
- `docusaurus.config.js` lists `docusaurus-plugin-llms` in `plugins`, so
  `website/build/llms.txt` and `llms-full.txt` are produced on every build.
- The site consumes the package via a local `file:..` dependency so the docs
  always demo the in-repo version.
- `baseUrl: '/docusaurus-plugin-llms/'`, `url: 'https://rachfop.github.io'`,
  `organizationName: 'rachfop'`, `projectName: 'docusaurus-plugin-llms'`
  (project Pages URL: `https://rachfop.github.io/docusaurus-plugin-llms/`).

Deployment: `.github/workflows/deploy-docs.yml` builds the site and publishes
with the official Pages actions (`actions/configure-pages`,
`actions/upload-pages-artifact`, `actions/deploy-pages`) on push to `main`.
Pages source set to "GitHub Actions" in repo settings (manual, one-time; noted
in the workflow README).

## Information architecture

The README maps to this sidebar. Source section in parentheses.

- **Introduction**: what it does, features, the llmstxt.org standard (Features)
- **Getting started**: install, zero-config quick start, first build
  (Installation, Configuration Options)
- **Guides/**
  - Output files: `llms.txt`, `llms-full.txt`, markdown file generation
    (Markdown File Generation, How It Works)
  - Selecting and ordering documents: `ignoreFiles`, `includeOrder`,
    `includeUnmatchedLast`, path transformation (Ordering, Path Transformation)
  - Multiple documentation sections and blog (Multiple sections, `docsDir` array)
  - Custom LLM files (Custom LLM Files)
  - Content cleaning: `excludeImports`, `removeDuplicateHeadings`, by use case
    (Content Cleaning Options)
  - Image URL rewriting (`rewriteImageUrls`)
  - Root content and front matter (`rootContent`, `fullRootContent`,
    `keepFrontMatter`)
  - Partials support (Docusaurus Partials Support)
  - Large sites: batch processing and logging (`processingBatchSize`, `logLevel`)
- **Reference/**
  - Configuration options: full table of all `PluginOptions` fields, grounded in
    `src/types.ts` (Available Options)
  - How it works and implementation details (How It Works, Implementation Details)
- **Best practices** (Best Practices)
- **Contributing**: testing, future enhancements (Testing, Future Enhancements)

`CHANGELOG.md` stays at repo root and is linked, not duplicated.

### Options coverage check

The reference page must cover every field in `PluginOptions` (`src/types.ts`):
`generateLLMsTxt`, `generateLLMsFullTxt`, `docsDir`, `ignoreFiles`, `title`,
`description`, `llmsTxtFilename`, `llmsFullTxtFilename`, `includeBlog`,
`pathTransformation`, `includeOrder`, `includeUnmatchedLast`, `customLLMFiles`,
`version`, `excludeImports`, `removeDuplicateHeadings`, `generateMarkdownFiles`,
`keepFrontMatter`, `rootContent`, `fullRootContent`,
`preserveDirectoryStructure`, `processingBatchSize`, `addMdExtension`,
`logLevel`, `warnOnIgnoredFiles`, `rewriteImageUrls`, `useRelativeUrls`. Plus
the `CustomLLMFile` and `DocsSection` sub-interfaces.

## Content production process

Each page is produced with the repo's `doc-workflow` skill (plan → research →
verify examples → draft → connect → review), adapted to this project:

- **Research/verify** grounds every option name, default, and behavioral claim
  in `src/*.ts` (not memory). Config snippets are checked against the real
  option surface; where practical, `generateMarkdownFiles`-style claims are
  confirmed by reading `generator.ts` / `processor.ts`.
- MAX/Mojo-specific phases (instantiation checks, architecture-pattern search,
  pixi toolchain pins) are not applicable and are skipped.

Final editorial trio over every page and the slimmed README:

1. `/docs-copyedit`: Markdown style, backticks/inline-code, API links.
2. `/docs-editorial`: quality sweep (reading level, archetype fit, AI-ingestion).
3. `/deslop`: remove reflexive caveats and AI slop.

## Sequence

1. Scaffold `website/` (Docusaurus, plugin wired in, config for Pages).
2. Split README into pages per the IA, each via `doc-workflow`.
3. Run the editorial trio on all pages.
4. Slim `README.md` to a landing page + editorial trio.
5. Add `.github/workflows/deploy-docs.yml`.
6. Verify: local `npm run build` in `website/` produces `llms.txt` /
   `llms-full.txt` and the site renders; sidebar has no orphan/broken links.

## Out of scope

- Versioned docs (Docusaurus versioning).
- i18n / translations.
- Custom theme or landing-page React work beyond default Docusaurus classic.
- Rewriting `CHANGELOG.md`.
- Publishing a new npm release.

## Success criteria

- A reader can find any feature's guide from the sidebar without scrolling a
  monolith, and every `PluginOptions` field is documented in the reference.
- `npm run build` in `website/` succeeds and emits `llms.txt` / `llms-full.txt`.
- Pushing to `main` publishes the site to GitHub Pages via Actions.
- README is a concise landing page pointing to the site.
