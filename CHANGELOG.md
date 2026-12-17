# Changelog

All notable changes to the docusaurus-plugin-llms will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- A relative doc link in a sibling item of a list nested with four spaces is
  rewritten. It was treated as an indented code block and kept its relative
  path (`./b.md`).
- A relative doc link on an indented line inside an HTML block (`<div>`,
  `<details>` and the other CommonMark HTML block tags) is rewritten.
- In documents Docusaurus parses as MDX (`markdown.format` `mdx`, the default,
  or `detect` for `.mdx` files), indentation no longer keeps a link relative:
  MDX has no indented code blocks. Fenced code and inline code still stay as
  written.

## [0.7.0] - 2026-12-09

### Changed

- `minimatch` moves from `9.0.3` to `^11.0.12` and `yaml` from `2.8.1` to `^2.9.1`,
  which clears GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 and GHSA-48c2-rrv3-qjmp from
  the plugin's own dependency tree. The fix for GHSA-c859-jr93-m5j4 starts at
  `minimatch` 11.0.8, which requires Node 20 or later, so the plugin requires
  `node >=20.0`. Docusaurus 3.9 and later require the same version. `0.6.x`
  keeps `node >=18.0`, the exact pins and their advisories (#102).

### Fixed

- With `generateMarkdownFiles`, a page whose route keeps a number prefix
  (`id: 01-setup`, served at `/docs/01-setup`) gets its Markdown copy at
  `docs/01-setup.md`, so the copy is at the page URL with `.md` added. Number
  prefixes are still stripped from paths that come from the source file (#103).
- A numbered file without an explicit `id` or `slug` matches its stripped route
  first, as Docusaurus derives it, so it no longer takes the route of another
  doc whose explicit `id` keeps the prefix.

## [0.6.2] - 2026-11-18

### Fixed

- In a site with `versions`, blog posts reach every version's custom LLM files,
  so a custom file whose `includePatterns` match the blog directory is written
  for versions under a path prefix as well. The posts' markdown files keep
  their unprefixed links and are written once, at the site root.
- A docs section that points at the blog directory keeps its documents in every
  version: only posts collected through `includeBlog` count as unversioned
  content, so a prefixed version no longer drops them from its standard files.
- With `generateMarkdownFiles` enabled, relative links between docs point to
  each target's generated Markdown file in per-page copies, `llms-full.txt`,
  and full-content custom files. Inline and reference-style links keep their
  query strings and fragments; `useRelativeUrls` writes these targets as paths
  from the site root (#97).
- The plugin writes the Markdown copy for a route that ends in `.md` as
  `fiber.md.md`, beside Docusaurus's `fiber.md/index.html` route directory. If
  a copy cannot be written, the plugin logs the path, links the page's HTML
  route, and writes the remaining LLM files (#98).

## [0.6.1] - 2026-10-02

### Added

- `versions[].routePrefix`, for explicit versions served inside the route base
  path (`/docs/<version>/`) (#88).

### Changed

- `versions: 'auto'` follows Docusaurus versioning: the last version writes the
  root files, the current docs go under `next/` with the label `Next`, and the
  docs plugin's `lastVersion`, `includeCurrentVersion`, `onlyIncludeVersions`,
  and `disableVersioning` options apply (#88, #93).
- Each locale's files use the page translations in `i18n/<locale>/` (#88).
- HTML tables, line breaks, and `<img>` tags become Markdown text and images,
  and HTML and MDX comments are removed (#85).
- Duplicate `llms-full.txt` headings get a space before the suffix:
  `## Install (Api)` (#86).
- Option validation rejects output paths outside the build directory,
  duplicate output file names, a `processingBatchSize` that isn't a positive
  integer, and invalid per-version options (#78, #84, #88).

### Fixed

- Links and Markdown file paths match the routes Docusaurus builds for index
  and README pages, slugs and ids, number-prefixed files, date-prefixed blog
  posts, multi-section and `baseUrl` sites, and paths with spaces or accents
  (#74, #77, #87).
- Content cleaning keeps prose lines that start with "import", code samples
  inside partials, and blank lines inside code, and long JSX tags don't hang
  the build (#85).
- Page descriptions skip code fences, tables, admonitions, JSX, and comments,
  and a wrapped first paragraph is joined before it's truncated (#76, #85,
  #86).
- Generated files stay inside the build directory and don't overwrite each
  other (#84).
- Empty and unclosed code fences are left as written, `<img>` tags with a
  `require()` source become Markdown images, and `@site/` images are
  rewritten (#92).
- `logLevel: 'quiet'` prints errors only, and each plugin instance uses its
  own level (#78, #86).
- Titles with brackets or line breaks, components in `preserveComponents`
  named like HTML tags, `TabItem` labels, the blog heading on multi-section
  sites, and image rewriting for relative paths (#86).

### Documentation

- Corrected documented option behavior, and documented how titles and
  descriptions are chosen, directory index pages, versioned sites, and
  translated sites (#79, #82, #88).

## [0.6.0] - 2026-08-31

### Fixed

- **`<TabItem label="A > B">` leaked tag fragments**: the TabItem label
  emitter cut its tag match at the first `>`, so a quoted label containing `>`
  dumped the rest of the tag into the output as prose. The matcher is now
  attribute-aware, like the PascalCase stripper.
- **Multi-line descriptions rendered as broken blockquotes**: a frontmatter
  description spanning lines quoted only its first line, leaving the rest as
  prose under the heading. Every line is now blockquoted.
- **`$` sequences corrupted partial content**: partial files were spliced
  with a string replacement, so shell/perl patterns like `echo $1`, `kill $$`,
  or `$&` in a partial's code samples were silently rewritten (attr values
  substituted, tags re-inserted, document fragments duplicated). The splice
  now ignores replacement patterns.
- **CRLF line endings corrupted output**: files authored or checked out with
  Windows line endings had their fenced code blocks unmasked (imports and HTML
  inside code samples were stripped) and their descriptions mis-extracted (a
  heading-only file got the heading as description; a heading-less file got
  the entire document). `readFile` now normalizes CRLF/CR to LF.
- **Root slug (`slug: "/"`) crossed version subtrees**: in multi-version
  mode, a section-root page linked to the current version's route (e.g.
  `/docs`) instead of its own version's (`/stable/docs`). Root-slug resolution
  now honors version and section scoping.
- **`siteConfig.url` with a trailing slash** produced `//baseUrl` in every
  generated URL, mismatching sitemap.xml.
- **`routeBasePath` with a leading/trailing slash** (e.g. `'/docs'`) silently
  disabled route scoping for that section, falling every doc back to
  heuristic URLs. Slashes are now normalized.
- **Blog detection misclassified sibling sections**: any directory whose name
  merely started with the blog dir (e.g. a `blog-api` docs section next to
  `blog`) was treated as the blog for fallback URL construction.
- **Code-fence samples containing `import` statements were rewritten**: a
  fenced sample of an import line was resolved as a real partial import and
  spliced the partial's content into the code sample (or dropped the line when
  the target did not exist). Partial-import resolution now runs on fence-masked
  content.
- **`llms-full.txt` flattened heading hierarchy**: each document's inner
  `## Foo` stayed at `##`, colliding with the `## {title}` document header, and
  the document's own title H1 appeared again under its header. Inner headings
  are now demoted one level under the document header, and the duplicate title
  heading is removed.
- **Individual `.md` files duplicated their title and intro**: the file header
  emitted `# {title}` plus the description blockquote, then the body repeated
  the identical H1 and (for pages whose description was auto-extracted from
  the first paragraph) the identical paragraph. Both duplicates are now
  stripped from the body.
- **Triple blank lines in `llms-full.txt`**: stripping a body's duplicate
  title heading left its surrounding blank lines behind. Gaps now collapse to
  a single blank line.
- **Numeric frontmatter `description` dropped**: an unquoted YAML number
  (`description: 2024`) was silently discarded instead of used as text; it is
  now coerced like `title`/`slug`/`id`.
- **`applyMdExtension` mangled bare origins**: a bare site URL would become
  `https://site.com.md`; the trailing slash is now preserved.

### Added

- **`preserveComponents` option**: an array of MDX/JSX component names whose
  tags pass through untouched instead of being stripped, for components that
  render meaningful content themselves (e.g. a swizzled
  `<PackageManagerTabs command="add my-package" />`). Matching is exact on
  the component name, and tags inside code fences are still left alone.
  ([#64](https://github.com/rachfop/docusaurus-plugin-llms/issues/64))
- **CI workflow**: the repository now runs build + unit + integration tests on
  Node 18/20/22 for every pull request and push to `main`.

### Fixed

- **Prop content lost in JSX stripping**: the attribute-aware stripper
  (0.5.0) dropped non-`children` prop values wholesale, deleting content like
  the command inside `<PackageManagerTabs command="..." />`. Attribute values
  are now parsed and their text is preserved. ([#68](https://github.com/rachfop/docusaurus-plugin-llms/pull/68),
  [#64](https://github.com/rachfop/docusaurus-plugin-llms/issues/64))
- **`<TabItem>` collapsed its label**: `<TabItem>` tags now degrade to a
  readable outline instead of a bare body: the `label` (or `value`) is emitted
  as a bold line before the tab body. ([#64](https://github.com/rachfop/docusaurus-plugin-llms/issues/64))
- **Imported MDX page bodies silently dropped**: only imports whose path
  contained `_` or `/partials/` were inlined; a normally-named `.mdx` page body
  imported as a component was stripped without its content. Every `.mdx`/`.md`
  import is now inlined, and imports using webpack-style aliases other than
  `@site` (e.g. `@global/components/x.mdx`) resolve against the site directory.
  Failed resolutions warn with the specifier and importing file. ([#65](https://github.com/rachfop/docusaurus-plugin-llms/issues/65))
- **Imports inside partial code fences stripped**: when a partial was inlined,
  `import` lines inside its fenced code samples were removed. Code fences are
  masked before partial splicing, so samples survive verbatim. ([#69](https://github.com/rachfop/docusaurus-plugin-llms/pull/69))
- **Absolute slugs double-prefixed**: a frontmatter `slug` starting with `/`
  was prefixed with the route base path again, producing URLs like
  `.../docs/team-b/docs/faq.md`. Absolute slugs are now used as-is. ([#63](https://github.com/rachfop/docusaurus-plugin-llms/pull/63))
- **Multiple `docsDir` entries collapsed to the first**: with
  `docsDir: ['docs', 'blog']`, every page resolved to the first matching
  section, mis-routing pages and leaking `blog` URLs into `docs` output.
  Sections now resolve per-file, routes are scoped per-section, and the new
  `blogDir`/`blogRouteBasePath` options configure a blog alongside docs. ([#67](https://github.com/rachfop/docusaurus-plugin-llms/pull/67))

### Documentation

- README restructured into a full `docs/` site: installation, configuration,
  output files, content cleaning, best practices, and per-feature guides. ([#61](https://github.com/rachfop/docusaurus-plugin-llms/pull/61))
- Corrected the JSDoc default for `generateMarkdownFiles`. ([#62](https://github.com/rachfop/docusaurus-plugin-llms/pull/62))
- New "Validating the deployed output" section in best practices. ([#66](https://github.com/rachfop/docusaurus-plugin-llms/pull/66))

### Thanks

This release exists because of its contributors. Thanks to everyone who
opened pull requests: [adeelehsan](https://github.com/adeelehsan),
[AlexAdiaconitei](https://github.com/AlexAdiaconitei),
[anupamme](https://github.com/anupamme), [canuto](https://github.com/canuto),
[deka0106](https://github.com/deka0106), [F-OBrien](https://github.com/F-OBrien),
[ilanazholobovsky](https://github.com/ilanazholobovsky),
[kingsword09](https://github.com/kingsword09), [Konkrad](https://github.com/Konkrad),
[nicolasiscoding](https://github.com/nicolasiscoding),
[portdeveloper](https://github.com/portdeveloper),
[puehringer](https://github.com/puehringer), [scottamain](https://github.com/scottamain),
[smol-ninja](https://github.com/smol-ninja), [statico](https://github.com/statico),
and [svrnm](https://github.com/svrnm).

Thanks to everyone who filed issues that shaped this release:
[allxsmith](https://github.com/allxsmith), [anvme](https://github.com/anvme),
[benfoster](https://github.com/benfoster), [canuto](https://github.com/canuto),
[critesjosh](https://github.com/critesjosh), [ctauchen](https://github.com/ctauchen),
[cyrusmith](https://github.com/cyrusmith), [dineshpinto](https://github.com/dineshpinto),
[emertechie](https://github.com/emertechie), [fflaten](https://github.com/fflaten),
[ilanazholobovsky](https://github.com/ilanazholobovsky),
[johngrimes](https://github.com/johngrimes), [manuelmeurer](https://github.com/manuelmeurer),
[nicolasiscoding](https://github.com/nicolasiscoding), [PaulRBerg](https://github.com/PaulRBerg),
[prdai](https://github.com/prdai), [quangdusk](https://github.com/quangdusk),
[Rajesh11082005](https://github.com/Rajesh11082005), [ratansen](https://github.com/ratansen),
[Rob-Purbrick](https://github.com/Rob-Purbrick), [scottamain](https://github.com/scottamain),
[smol-ninja](https://github.com/smol-ninja),
[sujanmoi-kasm](https://github.com/sujanmoi-kasm), [thomhurst](https://github.com/thomhurst),
[wparad](https://github.com/wparad), and [yada](https://github.com/yada).
If you reported a problem, tested a pre-release, or shared feedback along
the way, that work made 0.6.0 better. Thank you.

## [0.5.1] - 2026-07-22

### Fixed

- **Numeric frontmatter `slug`/`id` ignored**: an unquoted numeric `slug`/`id`
  (YAML parses `slug: 2025` as a number) is now coerced to a string, matching how
  Docusaurus routes it, so the `.md` is written at the correct route instead of a
  fallback filename. ([#58](https://github.com/rachfop/docusaurus-plugin-llms/issues/58))
- **`baseUrl` applied twice on disk**: with a non-root `baseUrl`, individual
  `.md` files were written nested under the baseUrl segment, so their links
  404'd. The baseUrl path is now stripped before deriving the physical file
  location. ([#59](https://github.com/rachfop/docusaurus-plugin-llms/pull/59))
- **Compound numeric prefixes**: ordering prefixes are now parsed like
  Docusaurus's `DefaultNumberPrefixParser` (e.g. `03--1.6.X` → `1.6.X`), and
  version-like names such as `7.0-foo` are preserved. ([#59](https://github.com/rachfop/docusaurus-plugin-llms/pull/59))
- **Explicit frontmatter `slug`/`id` overridden by a coincidental route**: an
  authoritative `slug`/`id` (including `slug: "/"`) is now consulted before the
  filename-tail heuristic, so a root page no longer loses its route to an
  unrelated file. ([#59](https://github.com/rachfop/docusaurus-plugin-llms/pull/59))

## [0.5.0] - 2026-07-17

### Added

- **Multi-version output** via a new `versions` option. Generate a separate set
  of LLM files per documentation version, each written under its own
  subdirectory with links scoped to that version's routes. Accepts an explicit
  array of versions (`{ name, label, docsDir, path, customLLMFiles, includeOrder }`)
  or `'auto'` to detect them from Docusaurus docs versioning (`versions.json` +
  `versioned_docs/`). Omitting `versions` preserves the existing single-root
  behavior. Unset per-version fields fall back to the top-level options.

## [0.4.5] - 2026-07-13

### Fixed

- **Code samples corrupted by content cleaning**: HTML/JSX tag stripping, `import` removal (`excludeImports`), image-URL rewriting, and title detection now skip fenced code blocks and inline code, so examples shown in code blocks are preserved verbatim.
- **Global `version` option ignored**: it's now included in `llms.txt`/`llms-full.txt` (previously only per-custom-file `version` worked).
- **`draft: "true"`**: quoted-string frontmatter is now skipped like the boolean `true`.
- **MDX/JSX component tags**: tags like `<Tabs>`/`<TabItem>` are now stripped from generated text, keeping their inner content.
- **Custom-file `includeUnmatchedLast`**: now defaults to `true` (matching standard files), so `includePatterns`-selected docs aren't dropped when `orderPatterns` doesn't list them.
- **`pathTransformation.ignorePaths`**: no longer leaves a trailing slash when removing a terminal segment, and tolerates entries written with a trailing slash.
- **`buildImageAssetMap`**: no longer indexes non-image build assets.

## [0.4.4] - 2026-07-13

### Fixed

- **`.md` links returning 404** (#41) : `addMdExtension` appended `.md` to `llms.txt` links by default, but the `.md` files are only produced when `generateMarkdownFiles` is enabled, so the links pointed to files that didn't exist. `.md` is now appended only when the markdown files are actually generated; otherwise links point to the normal doc routes.

## [0.4.3] - 2026-07-13

### Added

- **`useRelativeUrls` option** (#37, #42) : opt-in (`false` by default) that emits origin-relative links in `llms.txt` (e.g. `/docs/page.md`) instead of absolute URLs. Useful for subpath deployments where the site `url` can't be pinned to the real deployment host. The baseUrl portion of the path is preserved.

## [0.4.2] - 2026-07-13

### Fixed

- **baseUrl dropped from generated URLs** (#43) : sites deployed to a subpath (e.g. `baseUrl: '/docs/'`) had the base path silently discarded, producing links to the wrong location. The baseUrl pathname is now preserved on both the resolved-route and fallback code paths, and is added to a route only when not already present (so it's never dropped or duplicated).
- **Trailing slash in `docsDir`** (#43) : a `docsDir` like `'foo/'` produced a doubled slash that prevented the prefix from being stripped. The prefix is now normalized before use.

## [0.4.1] - 2026-07-13

### Added

- **`rewriteImageUrls` option**: opt-in (`false` by default) that rewrites relative image references (`./img/`, `../img/`, `../../img/`, etc.) in generated `.md` files and `llms-full.txt` to absolute hashed URLs served by the site (e.g. `https://site.com/assets/images/diagram-abc123.png`). Resolves images being inaccessible to LLMs reading the served markdown.
  - Scans `build/assets/images/` after the build and builds a basename → hashed-path lookup map.
  - Uses byte-comparison to disambiguate when two source images share the same filename.
  - Images not bundled by Docusaurus (e.g. unreferenced files) are left unchanged.

- **Generated `.md` paths now match page URLs**: when `generateMarkdownFiles: true`, each file is placed at the path derived from the resolved Docusaurus route (e.g. `guia/setup.md`) rather than a title-slugified name, so the `.md` is reachable at the same URL as the HTML page with a `.md` extension.

- **Numeric ordering prefix stripping**: `01-`, `02-` style prefixes are now stripped from every path segment when deriving output paths, matching the clean URLs that Docusaurus itself produces.

## [0.3.1] - 2026-04-14

### Fixed

- **[#31]** Doubled `docs/docs/` paths when `routeBasePath: '/'` and docs live in a nested `docs/` subdirectory
- **[#30]** `trailingSlash: true` not reflected in generated URLs

### Changed

- Replaced `routeMap` construction with suffix-based matching against Docusaurus's `routesPaths`, removing ~150 lines of production code and five edge-case helper functions
- `pathTransformation` is now only applied as a fallback when a file cannot be matched to a known Docusaurus route

## [0.3.0] - 2026-02-07

### Fixed

#### Critical Bug Fixes (GitHub Issues)

- **[#19]** PluginOptions type compatibility with Docusaurus - Added index signature to resolve TypeScript errors ([322f17a](https://github.com/rachfop/docusaurus-plugin-llms/commit/322f17a))
- **[#23]** YAML encoding for special characters and emojis - Added proper YAML.stringify options ([adce852](https://github.com/rachfop/docusaurus-plugin-llms/commit/adce852))
- **[#25]** includeOrder pattern matching - Now matches against both site-relative and docs-relative paths ([14e21e5](https://github.com/rachfop/docusaurus-plugin-llms/commit/14e21e5))
- **[#15]** Numbered prefix handling - Uses Docusaurus resolved routes before manual prefix removal ([b28c6c9](https://github.com/rachfop/docusaurus-plugin-llms/commit/b28c6c9))

#### Data Integrity & Validation

- Strip UTF-8 BOM from markdown files to prevent parsing errors ([1aa2f8a](https://github.com/rachfop/docusaurus-plugin-llms/commit/1aa2f8a))
- Validate and handle empty frontmatter fields ([d16ff49](https://github.com/rachfop/docusaurus-plugin-llms/commit/d16ff49))
- Add type validation for frontmatter properties ([54aa9a4](https://github.com/rachfop/docusaurus-plugin-llms/commit/54aa9a4))
- Add error handling for URL constructor to prevent crashes ([e00fbfc](https://github.com/rachfop/docusaurus-plugin-llms/commit/e00fbfc))
- Add proper URL encoding for path segments ([2629e6f](https://github.com/rachfop/docusaurus-plugin-llms/commit/2629e6f))
- Escape regex special characters in ignorePath to prevent syntax errors ([c1039ed](https://github.com/rachfop/docusaurus-plugin-llms/commit/c1039ed))
- Prevent regex lastIndex state leakage in import detection ([057f6ac](https://github.com/rachfop/docusaurus-plugin-llms/commit/057f6ac))

#### Path & File Handling

- Improve filename sanitization to preserve valid characters ([ebb89d8](https://github.com/rachfop/docusaurus-plugin-llms/commit/ebb89d8))
- Add path length validation and shortening for Windows compatibility ([0a7e7f2](https://github.com/rachfop/docusaurus-plugin-llms/commit/0a7e7f2))
- Handle whitespace-only strings in path operations ([696e30d](https://github.com/rachfop/docusaurus-plugin-llms/commit/696e30d))
- Handle slugs with / as nested directory paths ([ae371f1](https://github.com/rachfop/docusaurus-plugin-llms/commit/ae371f1))
- Correct baseUrl concatenation logic ([84c9a39](https://github.com/rachfop/docusaurus-plugin-llms/commit/84c9a39))

#### Safety & Robustness

- Add bounds checking for array access to prevent undefined propagation ([3cebd65](https://github.com/rachfop/docusaurus-plugin-llms/commit/3cebd65), [ff77b91](https://github.com/rachfop/docusaurus-plugin-llms/commit/ff77b91))
- Add iteration limit to prevent infinite loops in path collision detection ([61a859b](https://github.com/rachfop/docusaurus-plugin-llms/commit/61a859b))
- Add iteration limit to unique identifier generation ([3248176](https://github.com/rachfop/docusaurus-plugin-llms/commit/3248176))
- Standardize null/undefined handling patterns ([1e24c75](https://github.com/rachfop/docusaurus-plugin-llms/commit/1e24c75))
- Improve error type safety with unknown instead of any ([d2894f3](https://github.com/rachfop/docusaurus-plugin-llms/commit/d2894f3))
- Standardize empty collection handling with consistent logging ([40846c5](https://github.com/rachfop/docusaurus-plugin-llms/commit/40846c5))

#### Performance & Scalability

- Add batch processing to prevent OOM on large sites (1000+ pages) ([caa85a2](https://github.com/rachfop/docusaurus-plugin-llms/commit/caa85a2))

### Added

#### Features

- Configurable logging system for better debugging and quieter output ([79dab0d](https://github.com/rachfop/docusaurus-plugin-llms/commit/79dab0d))
- Comprehensive input validation utilities ([112ad2c](https://github.com/rachfop/docusaurus-plugin-llms/commit/112ad2c))
- Ignored files warning feature for better user feedback ([c6559c1](https://github.com/rachfop/docusaurus-plugin-llms/commit/c6559c1))

#### Documentation

- Add batch processing documentation to README ([6df318b](https://github.com/rachfop/docusaurus-plugin-llms/commit/6df318b))
- Improve JSDoc documentation for normalizePath function ([0e1b0d8](https://github.com/rachfop/docusaurus-plugin-llms/commit/0e1b0d8))
- Add pattern matching documentation and examples ([14e21e5](https://github.com/rachfop/docusaurus-plugin-llms/commit/14e21e5))
- Add numbered prefix handling documentation ([b28c6c9](https://github.com/rachfop/docusaurus-plugin-llms/commit/b28c6c9))

### Changed

#### Code Quality Improvements

- Extract nested conditionals to helper functions ([5e31591](https://github.com/rachfop/docusaurus-plugin-llms/commit/5e31591))
- Extract magic numbers to named constants and improve truncation ([9d95f4b](https://github.com/rachfop/docusaurus-plugin-llms/commit/9d95f4b))

### Testing

- Add integration test for plugin options validation ([1db8a94](https://github.com/rachfop/docusaurus-plugin-llms/commit/1db8a94), [e690ffc](https://github.com/rachfop/docusaurus-plugin-llms/commit/e690ffc))
- Add comprehensive filename sanitization tests ([16de4d9](https://github.com/rachfop/docusaurus-plugin-llms/commit/16de4d9))
- Add comprehensive Windows path normalization tests ([4151051](https://github.com/rachfop/docusaurus-plugin-llms/commit/4151051))
- Add YAML encoding test suite ([adce852](https://github.com/rachfop/docusaurus-plugin-llms/commit/adce852))
- Add pattern matching test suite with 8 scenarios ([14e21e5](https://github.com/rachfop/docusaurus-plugin-llms/commit/14e21e5))
- Add numbered prefix test suite ([b28c6c9](https://github.com/rachfop/docusaurus-plugin-llms/commit/b28c6c9))
- Add URL encoding tests ([2629e6f](https://github.com/rachfop/docusaurus-plugin-llms/commit/2629e6f))
- Add URL error handling tests ([e00fbfc](https://github.com/rachfop/docusaurus-plugin-llms/commit/e00fbfc))
- Add regex escaping tests ([c1039ed](https://github.com/rachfop/docusaurus-plugin-llms/commit/c1039ed))
- Add regex lastIndex tests ([057f6ac](https://github.com/rachfop/docusaurus-plugin-llms/commit/057f6ac))
- Add whitespace path tests ([696e30d](https://github.com/rachfop/docusaurus-plugin-llms/commit/696e30d))
- Add unique identifier iteration limit tests ([3248176](https://github.com/rachfop/docusaurus-plugin-llms/commit/3248176))
- Add batch processing tests ([caa85a2](https://github.com/rachfop/docusaurus-plugin-llms/commit/caa85a2))
- Add input validation tests ([112ad2c](https://github.com/rachfop/docusaurus-plugin-llms/commit/112ad2c))
- Add BOM handling tests ([1aa2f8a](https://github.com/rachfop/docusaurus-plugin-llms/commit/1aa2f8a))
- Add path length validation tests ([0a7e7f2](https://github.com/rachfop/docusaurus-plugin-llms/commit/0a7e7f2))
- Add nested path tests ([ae371f1](https://github.com/rachfop/docusaurus-plugin-llms/commit/ae371f1))
- Add baseURL handling tests ([84c9a39](https://github.com/rachfop/docusaurus-plugin-llms/commit/84c9a39))
- **Total:** 300+ tests across 50 test files, all passing

### Technical Details

This release focuses on stability, robustness, and addressing edge cases. Key improvements:

- **Windows Compatibility**: Path length validation, proper path normalization
- **Large Site Support**: Batch processing prevents OOM on sites with 1000+ pages
- **Type Safety**: Improved TypeScript types, proper error handling
- **Input Validation**: Comprehensive validation prevents crashes from invalid input
- **Pattern Matching**: Flexible pattern matching supports multiple path formats
- **URL Handling**: Robust URL construction with proper encoding and error handling
- **Frontmatter Parsing**: Handles special characters, emojis, and edge cases
- **Code Quality**: Reduced complexity, extracted helper functions, named constants

### Breaking Changes

None. This release maintains backward compatibility with v0.2.x.

### Migration Guide

No migration required. All changes are backward compatible.

[#19]: https://github.com/rachfop/docusaurus-plugin-llms/issues/19
[#23]: https://github.com/rachfop/docusaurus-plugin-llms/issues/23
[#25]: https://github.com/rachfop/docusaurus-plugin-llms/issues/25
[#15]: https://github.com/rachfop/docusaurus-plugin-llms/issues/15
[0.3.0]: https://github.com/rachfop/docusaurus-plugin-llms/compare/v0.2.2...v0.3.0

## [0.2.0] - 2025-01-20

### Added

- **Custom Root Content**: Support for customizable root-level content in generated files
  - New `rootContent` option for customizing the introductory content in `llms.txt`
  - New `fullRootContent` option for customizing the introductory content in `llms-full.txt`
  - Custom root content support for individual custom LLM files
  - Follows llmstxt.org standard allowing markdown sections after title/description
  - Enables project-specific context, technical specifications, and navigation hints

- **Docusaurus Partials Support**: Full support for Docusaurus partial files (MDX files prefixed with underscore)
  - Automatically excludes partial files (e.g., `_shared.mdx`) from being processed as standalone documents
  - Resolves and inlines partial content when imported in other documents
  - Handles both default and named imports: `import Partial from './_partial.mdx'`
  - Replaces JSX usage `<Partial />` with the actual partial content
  - Maintains source markdown approach while supporting partials

### Fixed

- **URL Resolution**: Plugin now uses actual resolved URLs from Docusaurus routes instead of guessing paths
  - Properly handles numbered prefixes in file names (e.g., `1-page.md` → `/docs/page`)
  - Uses Docusaurus's route data from the `postBuild` lifecycle hook
  - Falls back to the original path construction for backward compatibility
  - Adds comprehensive route matching including nested folders with numbered prefixes

### Technical Details

- **Partial Resolution**:
  - Partial files (starting with `_`) are automatically excluded from `readMarkdownFiles`
  - New `resolvePartialImports` function processes import statements and inlines content
  - Supports relative imports and properly resolves file paths
  - Gracefully handles errors with warnings if partials can't be resolved

- **Route Resolution**:
  - The plugin now receives route information from Docusaurus via the `postBuild` props
  - Creates a route map from all available routes (including nested routes)
  - Attempts multiple matching strategies to find the correct resolved URL:
    1. Direct route map lookup
    2. Numbered prefix removal at various path levels
    3. Fuzzy matching using `routesPaths` array
    4. Falls back to original path construction if no match found
  - Maintains backward compatibility with older Docusaurus versions or test environments

## [0.1.3] - 2024-05-20

### Added

- Version information support for LLM files
  - Global version setting for all generated files
  - Individual version settings for custom LLM files
  - "Version: X.Y.Z" displayed under description in all generated files
- Version information follows llmstxt.org standards for LLM-friendly documentation

### Benefits

- Provides clear versioning for LLM documentation files
- Helps AI tools and users track which version of documentation they're working with
- Allows content creators to maintain multiple versions of AI-friendly docs

## [0.1.2] - Previous release

Initial release with basic functionality.
