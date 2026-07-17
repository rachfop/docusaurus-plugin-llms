# Large sites

When you run the plugin over a large documentation set, two concerns dominate: keeping build memory under control and keeping the console output at a level that suits your environment. This guide covers three options that address those concerns: `processingBatchSize` for memory, `logLevel` for output verbosity, and `warnOnIgnoredFiles` for surfacing files the plugin skips. For the full option list, see [Configuration options](../reference/configuration-options).

All three options go in the plugin's option object, using the array configuration form:

```js
// docusaurus.config.js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        processingBatchSize: 50,
        logLevel: 'verbose',
        warnOnIgnoredFiles: true,
      },
    ],
  ],
};
```

## Control memory with `processingBatchSize`

When the plugin builds `llms-full.txt`, it concatenates the full content of every matched document into one file. On a large site this can hold a lot of content in memory at once, which risks out-of-memory errors. To bound that, the plugin processes documents in batches rather than all at once. The `processingBatchSize` option sets how many documents each batch holds, and it defaults to `100`.

Documents are processed one batch at a time, and document order is preserved across batch boundaries, so batching never changes the contents or ordering of the output. Its only effect is on memory use and, indirectly, speed.

Reach for a different batch size when your site's scale or your build environment pushes against the default:

- On large sites of 1000 or more documents, lower the batch size, for example to `50`, to reduce peak memory.
- In memory-constrained environments such as small CI runners, lower the batch size to avoid out-of-memory errors.
- On high-memory systems, raise the batch size, for example to `200`, to process more documents per batch.
- On small sites of fewer than 100 documents, leave the default; every document already fits in a single batch.

The following configuration lowers the batch size to `50` for a large site:

```js
// docusaurus.config.js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        processingBatchSize: 50,
      },
    ],
  ],
};
```

The plugin logs batch progress only when a build spans more than one batch, and only at the `verbose` log level described below.

## Control output with `logLevel`

The `logLevel` option sets how much the plugin prints during `docusaurus build`. It accepts `'quiet'`, `'normal'`, or `'verbose'`, and defaults to `'normal'`. The levels are cumulative: each one shows everything the level below it shows, plus more.

The three levels differ in what they emit:

- `'quiet'` prints errors only. Informational messages and warnings are suppressed. Use it for clean CI builds where you only want to hear about failures.
- `'normal'` prints errors, warnings, and standard progress messages, such as which files were generated and a final document count. This is the default and suits most builds.
- `'verbose'` prints everything `'normal'` prints, plus per-file detail: each individual Markdown file as it's generated and, on multi-batch builds, per-batch progress. Use it when debugging or when you want to see exactly what the plugin touched.

One consequence of the level ordering is that warnings, including the ignored-file warnings covered below, appear at `'normal'` and `'verbose'` but not at `'quiet'`. If you run quiet builds, you won't see those warnings.

The following configuration silences everything but errors for a CI build:

```js
// docusaurus.config.js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        logLevel: 'quiet',
      },
    ],
  ],
};
```

## Surface skipped files with `warnOnIgnoredFiles`

As the plugin walks your documentation directory, it collects `.md` and `.mdx` files and skips everything else, including files with no extension and files with an unsupported extension. This skipping is silent by default, which keeps the output clean but can hide a misnamed file you meant to include.

The `warnOnIgnoredFiles` option, which defaults to `false`, makes those skips visible. When set to `true`, the plugin emits a warning for each file it ignores, naming the path and the reason, so you can confirm nothing was dropped by mistake. Turn it on when auditing a large site or tracking down a document that's missing from the output:

```js
// docusaurus.config.js
module.exports = {
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        warnOnIgnoredFiles: true,
      },
    ],
  ],
};
```

Because these are warnings, they follow the `logLevel` rules above: they show at `'normal'` and `'verbose'` but not at `'quiet'`. If you enable `warnOnIgnoredFiles` for an audit, make sure `logLevel` is `'normal'` or `'verbose'` so the warnings actually print.
