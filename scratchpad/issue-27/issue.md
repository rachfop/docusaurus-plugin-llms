# Issue #27: Double slash in URLs when generateMarkdownFiles is true with root baseUrl

When `generateMarkdownFiles: true` and `baseUrl: '/'`, generated URLs in `llms.txt` contain a double slash:

```text
https://example.com//docs/intro.md
```

**Cause**: `generator.ts` line 327 does raw concatenation:
```ts
const newUrl = `${siteUrl}/${urlPath}`;
```

`siteUrl` already ends with `/` (from `url + baseUrl` where `baseUrl = '/'`), producing `//`.

**Fix**: Strip trailing slash before concatenating, consistent with how `processor.ts` handles it (lines 86, 151):
```ts
const baseUrl = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
const newUrl = `${baseUrl}/${urlPath}`;
```

**Config**:
```ts
url: 'https://example.com',
baseUrl: '/',
plugins: [['docusaurus-plugin-llms', { generateMarkdownFiles: true }]]
```

**Version**: 0.3.0
