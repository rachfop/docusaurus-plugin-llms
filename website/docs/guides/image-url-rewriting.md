# Image URL rewriting

Docusaurus source files reference images with paths relative to the source file, such as `./img/arch.png` or `../../img/infra.png`. Those paths work in the rendered site, but they break in the generated Markdown and `llms-full.txt` output: an LLM reading a file at an absolute URL has no source directory to resolve `../img/` against, so the image is unreachable.

The `rewriteImageUrls` option fixes this. When enabled, the plugin rewrites every relative image reference in generated content to an absolute URL that points at the hashed image in your build output. This guide covers what gets rewritten, how to turn it on, how the resolution works, and where it stops.

## What gets rewritten

During a Docusaurus build, referenced images are copied to `build/assets/images/` with a content hash appended to the filename, for example `arch-1a2b3c4d5e6f7890.png`. The generated `.md` files and `llms-full.txt` still carry the original relative paths. With `rewriteImageUrls: true`, the plugin scans that image directory after the build and replaces each relative reference with an absolute URL built from your site's `url` plus the hashed asset path.

The rewrite covers both Markdown and inline HTML image syntax:

- Markdown images: `![alt](./img/foo.png)`
- HTML `img` tags: `<img src="./img/foo.png" />`, with either quote style

Image references inside code blocks are left untouched, so examples that show image syntax stay intact.

Here's a relative reference in a source file:

```md
![Architecture diagram](./img/arch.png)
```

After rewriting, it points at the absolute, hashed URL:

```md
![Architecture diagram](https://yoursite.com/assets/images/arch-1a2b3c4d5e6f7890.png)
```

The plugin preserves any query string or fragment on the original path, so a reference like `./img/arch.png?raw=1` keeps its `?raw=1` suffix on the rewritten URL.

## Enable it

The option defaults to `false`. Add `rewriteImageUrls: true` to your plugin configuration using the array form. Image rewriting operates on generated Markdown, so it pairs with `generateMarkdownFiles`:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        generateMarkdownFiles: true,
        rewriteImageUrls: true, // opt-in: default is false
      },
    ],
  ],
};
```

The rewrite applies to both the individual `.md` files produced when `generateMarkdownFiles: true` and to `llms-full.txt`.

## How resolution works

After the build completes, the plugin builds a lookup map from each image's original basename to the list of hashed paths in `build/assets/images/`. It recovers the original basename by stripping the trailing `-{hash}` segment that webpack and Rspack append. Each relative reference in generated content is then resolved against that map:

1. The plugin extracts the basename from the relative path, for example `arch.png` from `./img/arch.png`.
2. It looks that basename up in the map.
3. On a single match, the reference is rewritten to the absolute hashed URL directly.
4. On multiple matches, where two source images share a filename but differ in content, the plugin reads the source file's bytes and compares them against each candidate to select the exact match.
5. On no match, the original relative path is kept unchanged.

## Limitations

The rewrite depends entirely on what Docusaurus bundled into `build/assets/images/`, which constrains its behavior in a few ways:

- Only images that Docusaurus bundled are rewritten. An image that no rendered page references never lands in `build/assets/images/`, so its reference stays relative.
- References to images outside the bundled directory, such as files served from `static/`, produce no match and are left as-is.
- When multiple images share a basename and the source file can't be read for byte comparison, the plugin can't disambiguate and keeps the original relative path.

For the full list of options and their defaults, see the [configuration options reference](../reference/configuration-options).
