# Contributing

Thanks for helping improve `docusaurus-plugin-llms`. This page covers how to build the plugin from source and run its test suites, plus where to find the roadmap and changelog. For how to install and configure the plugin in your own site, see [Getting started](./getting-started.md).

## Build the plugin

The plugin is written in TypeScript, and the compiled output in `lib` is what npm publishes. After you edit anything in `src`, compile it with `tsc` through the `build` script:

```bash
npm run build
```

If you're iterating and want the compiler to recompile on every save, run the `watch` script instead:

```bash
npm run watch
```

## Run the tests

The plugin includes tests in the `tests` directory that cover route resolution, path transformation, content cleaning, error handling, and more. The suite is split into unit tests and integration tests, and each has its own script.

To build the plugin and run every test in one step, use the `test` script:

```bash
npm test
```

To run only the unit tests, use the `test:unit` script:

```bash
npm run test:unit
```

To run only the integration tests, use the `test:integration` script:

```bash
npm run test:integration
```

The `test` script runs `build` before the tests, so it exercises freshly compiled output. The `test:unit` and `test:integration` scripts run against whatever is already in `lib`, so run `npm run build` first if you've changed the source. For more detailed testing instructions, see `tests/TESTING.md` in the repository.

## Roadmap

These features are planned for future versions:

- Advanced glob pattern matching for file filtering
- Support for i18n content
- Specific content tags for LLM-only sections

## Changelog

Released changes are recorded in the [`CHANGELOG.md`](https://github.com/rachfop/docusaurus-plugin-llms/blob/main/CHANGELOG.md) file in the repository.

## License

The project is licensed under the MIT License. The source lives on [GitHub](https://github.com/rachfop/docusaurus-plugin-llms).
