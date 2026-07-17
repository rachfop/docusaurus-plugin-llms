# Multiple sections and blog

By default, the plugin reads from a single `docs` directory. If your site keeps documentation in more than one place — say a `docs` instance for guides and a separate `api` instance for reference — you can point the plugin at each location and give each one its own heading in `llms.txt`. You can also fold your blog posts into the generated output. This guide covers both.

## Point the plugin at multiple directories

The `docsDir` option accepts either a string or an array. As a string, it names a single base directory (the default is `'docs'`). As an array of section objects, it describes several directories at once, so each one resolves against its own route base path and can carry its own heading in `llms.txt`.

Each section object has three fields:

- `path`: the filesystem path to the section, relative to the site directory (for example, `'docs'` or `'api'`). Required.
- `routeBasePath`: the Docusaurus `routeBasePath` the section is served under (for example, `'docs'` or `'api'`). Required.
- `label`: a human-readable heading for the section in `llms.txt`. Optional.

To generate output from a `docs` directory and an `api` directory, pass `docsDir` as an array using the `['docusaurus-plugin-llms', { ...options }]` array form:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        docsDir: [
          { path: 'docs', routeBasePath: 'docs', label: 'Guides' },
          { path: 'api', routeBasePath: 'api', label: 'API Reference' },
        ],
      },
    ],
  ],
};
```

When you configure two or more sections, each section's `label` becomes a `##` heading in `llms.txt`, and the documents from that section are listed beneath it. The configuration above produces grouped output like this:

```text
## Guides

- [Installation](https://example.com/docs/installation.md): Set up the project
- [Configuration](https://example.com/docs/configuration.md): Tune the defaults

## API Reference

- [Client](https://example.com/api/client.md): The client class
- [Options](https://example.com/api/options.md): Supported options
```

If you omit `label`, the plugin falls back to the section's `path` as the heading. Headings are only emitted when you configure two or more sections — a single section (whether you write it as a string or as a one-element array) produces the standard flat list with no `##` grouping.

## Include blog posts

Docusaurus blog content lives outside your documentation directories, so the plugin skips it unless you opt in. Set `includeBlog` to `true` to pull posts from the site's `blog` directory into the generated files:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        includeBlog: true,
      },
    ],
  ],
};
```

`includeBlog` defaults to `false`. When you enable it, blog posts are read from the `blog` directory at the root of your site and their links use the `blog` route prefix. Blog posts aren't grouped under a section heading; they're collected alongside your documentation. You can combine `includeBlog` with the array form of `docsDir` to gather multiple documentation sections and your blog in a single run.

For the full list of fields and their defaults, see the [configuration options reference](../reference/configuration-options).
