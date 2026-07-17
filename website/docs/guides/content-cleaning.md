# Content cleaning

MDX source files carry markup that helps a documentation site render but adds noise to the plain-text output an LLM reads: import statements for React components, and auto-generated headings whose body just repeats the heading text. This guide shows how to strip that noise with two options, `excludeImports` and `removeDuplicateHeadings`, and how to choose settings for your site.

Both options default to `false`, so the plugin preserves your content as written until you opt in. For the full option list, see [Configuration options](../reference/configuration-options).

## Remove import statements with `excludeImports`

MDX files pull in React components through JavaScript import statements. Those lines mean nothing to an LLM, so `excludeImports` deletes them from the generated output.

When `excludeImports` is `true`, the plugin removes lines that match an ES module import — including named imports, default imports, namespace imports (`import * as ...`), and side-effect imports (`import "...";`). Import statements written inside fenced or inline code blocks are left untouched, so a code sample that shows an `import` line still renders intact.

Enable it in the array form of the plugin config:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        excludeImports: true,
      },
    ],
  ],
};
```

Consider an MDX page that opens with a block of theme imports:

```markdown
import ApiTabs from "@theme/ApiTabs";
import DiscriminatorTabs from "@theme/DiscriminatorTabs";
import MethodEndpoint from "@theme/ApiExplorer/MethodEndpoint";
import MimeTabs from "@theme/MimeTabs";
import ParamsItem from "@theme/ParamsItem";

# Create user account

This endpoint creates a new user account...
```

With `excludeImports: true`, the import lines drop out and the content starts at the heading:

```markdown
# Create user account

This endpoint creates a new user account...
```

## Remove repeated heading text with `removeDuplicateHeadings`

Auto-generated API docs often place a line of body text directly under a heading that repeats the heading word for word. `removeDuplicateHeadings` removes that redundant line.

When `removeDuplicateHeadings` is `true`, the plugin scans each heading and looks at the next non-empty line. It removes that line only when the text matches the heading exactly and the line isn't itself a heading. A subheading or any line that differs from the heading text stays in place, so the option never collapses distinct sections.

Enable it the same way, in the array form:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        removeDuplicateHeadings: true,
      },
    ],
  ],
};
```

Consider two sections whose body text echoes each heading:

```markdown
# Create deliverable

Create deliverable

---

# Update user profile

Update user profile

---
```

With `removeDuplicateHeadings: true`, the echoed lines drop out and the headings remain:

```markdown
# Create deliverable

---

# Update user profile

---
```

## Combine both options

The two options are independent, so you can enable them together for the cleanest output. This pairing suits API documentation and other auto-generated content, where both import noise and repeated headings tend to appear:

```js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        excludeImports: true,
        removeDuplicateHeadings: true,
        generateLLMsTxt: true,
        generateLLMsFullTxt: true,
        docsDir: 'docs',
      },
    ],
  ],
};
```

## Choose settings by use case

Pick the combination that matches your source content:

- **Keep everything (default)**: Leave both options `false` to preserve imports and all body text. Use this when you want import statements available for reference and your docs have no repeated-heading patterns.
- **Import cleanup only**: Set `excludeImports: true` and leave `removeDuplicateHeadings: false`. Use this for MDX-heavy sites where you want to drop component imports but keep every line of prose.
- **Full cleanup**: Set both options `true` for the most concise output. Use this for API documentation and auto-generated content, where imports and repeated headings both add noise.
