# Root content and front matter

This guide covers two independent ways to shape what the plugin writes: injecting your own introductory text into the generated `llms.txt` and `llms-full.txt` files, and preserving selected front matter keys in the per-page Markdown output. Use `rootContent` and `fullRootContent` to add a custom intro to the top-level files, and use `keepFrontMatter` to carry chosen front matter fields through to the individual Markdown files.

All three options go in the plugin's option object, using the array configuration form:

```js
// docusaurus.config.js
plugins: [
  ['docusaurus-plugin-llms', {
    rootContent: '...',
    fullRootContent: '...',
    keepFrontMatter: ['title', 'description'],
  }],
],
```

## Inject custom intro content

The llmstxt.org standard allows zero or more Markdown sections (paragraphs, lists, and similar blocks, but not headings) after the title and description. The plugin places your `rootContent` and `fullRootContent` in that slot:

- `rootContent` appears in `llms.txt`, after the title and description and before the table of contents.
- `fullRootContent` appears in `llms-full.txt`, after the title and description and before the inlined content sections.

If you don't set these options, the plugin uses default messages instead:

- `llms.txt`: "This file contains links to documentation sections following the llmstxt.org standard."
- `llms-full.txt`: "This file contains all documentation content in a single document following the llmstxt.org standard."

Each option targets one file, so you can set them independently. This example gives the link index a short orientation paragraph and a list, and gives the full-content file a description of the bundle:

```js
['docusaurus-plugin-llms', {
  rootContent: `Welcome to the MyProject documentation.

This documentation covers:
- Installation and setup
- API reference
- Advanced usage guides
- Troubleshooting

For the latest updates, visit https://myproject.dev/changelog`,
  fullRootContent: `Complete offline documentation bundle for MyProject.

This file inlines every page as a single Markdown document.`,
}],
```

Because the value is a plain JavaScript string, you can also build it dynamically, for example to embed a generation timestamp:

```js
['docusaurus-plugin-llms', {
  fullRootContent: `Complete offline documentation bundle for MyProject v2.0.

**Format**: Markdown with code examples
**Last generated**: ${new Date().toISOString()}`,
}],
```

To set root content for a custom LLM file rather than the top-level files, use the `rootContent` field on each entry in `customLLMFiles`. See [Custom LLM files](./custom-llm-files) for that workflow.

## Preserve front matter in per-page files

When you enable per-page Markdown output, the plugin writes one `.md` file per documentation page. By default those files carry the title and description but drop the rest of each page's front matter. Set `keepFrontMatter` to an array of keys you want to retain, and the plugin copies those keys from the source page's front matter into the generated file:

```js
['docusaurus-plugin-llms', {
  generateMarkdownFiles: true,
  keepFrontMatter: ['tags', 'sidebar_position', 'custom_id'],
}],
```

The plugin copies only the keys you list, and only when a key is present in a page's front matter, so pages that lack a listed key are unaffected.

`keepFrontMatter` applies only when `generateMarkdownFiles` is enabled. It has no effect on `llms.txt` or `llms-full.txt`, which don't reproduce per-page front matter. To turn on the per-page Markdown output, see [Output files](./output-files).

## Related options

For the complete list of options and their defaults, see the [configuration options reference](../reference/configuration-options).
