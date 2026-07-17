# Selecting and ordering documents

By default, the plugin includes every Markdown file it finds under your docs directory and lists it in the order Docusaurus discovers it. This guide shows how to take control: exclude files you don't want, fix the order documents appear in, reshape the URLs the plugin generates, and choose between absolute and origin-relative links. For the full list of settings and their defaults, see the [configuration options reference](../reference/configuration-options).

All the examples use the array form of the plugin config:

```js
plugins: [
  ['docusaurus-plugin-llms', {
    // options go here
  }],
]
```

## Exclude files with `ignoreFiles`

Use `ignoreFiles` to drop files from every generated output. It takes an array of glob patterns, and any file matching a pattern is skipped. The default is an empty list, so nothing is excluded until you add patterns.

This example excludes an entire directory and a single file:

```js
ignoreFiles: [
  'private/**/*',       // Everything under docs/private
  'drafts/notes.md',    // One specific file
]
```

Patterns are matched against both the site-relative path (such as `docs/private/secret.md`) and the docs-relative path (such as `private/secret.md`), so you can write whichever form reads more naturally. Docs-relative patterns without the `docs/` prefix are the more portable choice.

## Order documents with `includeOrder`

Use `includeOrder` to control the sequence in which documents appear in the generated files. It takes an array of glob patterns, and the plugin emits documents in the order the patterns are listed. Within a single pattern, matching files keep their natural order. The default is an empty list, which leaves the discovery order untouched.

Like `ignoreFiles`, each pattern is matched against both the site-relative and docs-relative paths, so `docs/guides/*` and `guides/*` both match the same files. Use the docs-relative form (without the `docs/` prefix) for clarity and portability.

### A worked ordering example

Suppose your docs directory contains these files:

```text
docs/
  getting-started/installation.md
  getting-started/quick-start.md
  getting-started/config.md
  api/core/client.md
  advanced/tuning.md
```

This configuration puts two specific files first, then the rest of the getting-started section, then the API docs:

```js
includeOrder: [
  'getting-started/installation.md',  // Specific file first
  'getting-started/quick-start.md',   // Another specific file
  'getting-started/*.md',             // Remaining getting-started files
  'api/**/*.md',                      // All API docs
]
```

The plugin walks the patterns top to bottom and claims each file the first time a pattern matches it, so a file is never listed twice. With the config above, the output order is:

1. `getting-started/installation.md`
2. `getting-started/quick-start.md`
3. `getting-started/config.md` — caught by `getting-started/*.md`
4. `api/core/client.md` — caught by `api/**/*.md`

The `advanced/tuning.md` file matches none of the patterns. What happens to it depends on `includeUnmatchedLast`, described next.

## Control unmatched files with `includeUnmatchedLast`

When you use `includeOrder`, some files may not match any pattern. The `includeUnmatchedLast` option controls what happens to them. It defaults to `true`, so unmatched files are appended after all the ordered files. In the example above, `advanced/tuning.md` would appear last.

Set it to `false` to turn `includeOrder` into a strict allow-list: only files that match a pattern are included, and everything else is dropped.

This configuration includes only the public docs and excludes all other files:

```js
includeOrder: [
  'public-docs/**/*.md',
],
includeUnmatchedLast: false,
```

`includeUnmatchedLast` only takes effect when `includeOrder` has at least one pattern. Without ordering patterns, every file is included regardless of this setting.

## Reshape URLs with `pathTransformation`

The plugin builds each document's URL by matching its file path against the routes Docusaurus generates during the build. Because it uses the real routes, the generated URLs are correct for most sites without any extra configuration.

The `pathTransformation` option is a fallback for files the plugin can't match to a known route. It has two sub-options, both arrays of path segments and both empty by default:

- `ignorePaths`: segments to remove from the URL wherever they appear.
- `addPaths`: segments to prepend to the URL if they aren't already there.

### A worked path-transformation example

Start with the file `docs/manual/decorators.md` on a site whose URL is `https://example.com`. Without any transformation, the fallback URL is `https://example.com/docs/manual/decorators`.

This configuration removes the `docs` segment and prepends `api`:

```js
pathTransformation: {
  ignorePaths: ['docs'],
  addPaths: ['api'],
}
```

The plugin first strips `docs`, leaving `manual/decorators`, then prepends `api`, producing the URL `https://example.com/api/manual/decorators`. You can list multiple segments in either array, and `addPaths` skips any segment already present at the front of the path.

## Choose relative or absolute URLs with `useRelativeUrls`

By default the plugin emits absolute URLs, such as `https://example.com/docs/page.md`. Set `useRelativeUrls` to `true` to emit origin-relative URLs instead — the path only, including your site's `baseUrl`, such as `/docs/page.md`. The default is `false`.

Enable this option to link to a document:

```js
useRelativeUrls: true,
```

Relative URLs help when your site can't commit to a stable absolute `url`, such as a subpath deployment where the origin varies between environments.
