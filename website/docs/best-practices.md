# Best practices

Once the plugin is generating output, a few configuration patterns reliably produce cleaner files and better results. This page collects recommendations by content type and site concern. Each recommendation links to the guide that covers the option in depth, and the [configuration options reference](./reference/configuration-options) documents every option in full.

## Auto-generated API documentation

Auto-generated API pages (for example, OpenAPI output) tend to carry MDX component imports and repeated endpoint descriptions that add noise for language models. Turn on both cleaning options and generate a single comprehensive file:

```js
module.exports = {
  plugins: [
    ['docusaurus-plugin-llms', {
      excludeImports: true,           // Remove React component imports
      removeDuplicateHeadings: true,  // Remove redundant API endpoint descriptions
      generateLLMsFullTxt: true,      // Create comprehensive single file
    }],
  ],
};
```

The `excludeImports` and `removeDuplicateHeadings` options are covered in [Content cleaning](./guides/content-cleaning). For `generateLLMsFullTxt`, which produces a single `llms-full.txt` alongside `llms.txt`, see [Output files](./guides/output-files).

## Hand-written tutorials and guides

Hand-written content is usually worth keeping intact. Strip MDX imports, but leave headings alone so nothing you wrote is dropped, and use `includeOrder` to present pages in a logical reading sequence:

```js
module.exports = {
  plugins: [
    ['docusaurus-plugin-llms', {
      excludeImports: true,           // Remove any MDX imports
      removeDuplicateHeadings: false, // Keep all content as written
      includeOrder: [                 // Organize content logically
        'getting-started/*',
        'tutorials/*',
        'advanced/*'
      ]
    }],
  ],
};
```

For how `includeOrder` glob patterns resolve and how unmatched files are placed, see [Selecting and ordering documents](./guides/selecting-and-ordering).

## Multi-language documentation

When your docs cover more than one programming language, a per-language file lets a model load only the language it needs. Use `customLLMFiles` to emit one file per language, each scoped by an `includePatterns` glob:

```js
module.exports = {
  plugins: [
    ['docusaurus-plugin-llms', {
      excludeImports: true,
      removeDuplicateHeadings: true,
      customLLMFiles: [
        {
          filename: 'llms-python.txt',
          includePatterns: ['**/python/**/*.md'],
          fullContent: true,
          title: 'Python Documentation'
        },
        {
          filename: 'llms-javascript.txt',
          includePatterns: ['**/javascript/**/*.md'],
          fullContent: true,
          title: 'JavaScript Documentation'
        }
      ]
    }],
  ],
};
```

Each entry sets its own `filename`, `title`, and `fullContent` behavior. For the full field list and ordering options within a custom file, see [Custom LLM files](./guides/custom-llm-files).

## Performance

Content cleaning is cheap. It runs only during the LLM file generation phase, after HTML tag removal, so it doesn't affect your site's build performance. If your site is large enough that generation time or output size becomes a concern, the scoping and splitting techniques in [Large sites](./guides/large-sites) address it directly.

## Backward compatibility

Both `excludeImports` and `removeDuplicateHeadings` default to `false`, so existing configurations keep working unchanged. Only configs that explicitly enable these features see cleaned output, which makes them safe to adopt incrementally.
