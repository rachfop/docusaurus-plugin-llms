# Issue #26 Research: Dev Environment Support

## Answer: No, the plugin does NOT run in dev mode.

It only runs during `npm run build`, not `docusaurus start`.

## Rationale

The plugin uses the `postBuild` hook (`src/index.ts:289`):

```typescript
async postBuild(props?: Props & { content: unknown }): Promise<void> {
```

`postBuild` is only invoked by Docusaurus's build pipeline after SSG completes. The dev server (`docusaurus start`) does not call `postBuild`; it only invokes `loadContent`, `contentLoaded`, and `configureWebpack`.

## Is Dev Support Feasible?

Yes, technically: via `getPathsToWatch()` + file watcher, or a custom CLI command. But it's probably not worth the complexity:

- Users can run `npm run build` locally to test generation
- Dev mode overhead would be significant (rescanning all docs on every change)
- The plugin needs fully-rendered SSG output to work correctly

## Recommendation

Close as "by design": document the limitation in the README. Optionally add a note about using `npm run build` locally to preview output.
