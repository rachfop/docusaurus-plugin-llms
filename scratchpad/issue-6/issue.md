# Issue #6: [Feature Request] Add Support for Sectioning in llms.txt Generation

Currently `includeOrder` produces a flat list under a generic "Table of Contents" heading. Request is to support named sections grouping files, inspired by mkdocs-llmstxt.

**Example config**:
```js
sections: {
  'Getting started': [
    'getting-started/installation.md',
    'getting-started/first-steps.md',
  ],
  'Guides': [
    'guides/install-python.md',
    'guides/scripts.md',
  ],
}
```

**Desired output in llms.txt**:
```markdown
## Getting started
- [Features](https://...)
- [Installation](https://...)

## Guides
- [Installing Python](https://...)
- [Running scripts](https://...)
```
