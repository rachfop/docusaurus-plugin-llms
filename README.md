# docusaurus-plugin-llms

A Docusaurus plugin for generating LLM-friendly documentation following the [llmstxt standard](https://llmstxt.org/).

[![npm version](https://img.shields.io/npm/v/docusaurus-plugin-llms.svg)](https://www.npmjs.com/package/docusaurus-plugin-llms)
[![npm downloads](https://img.shields.io/npm/dm/docusaurus-plugin-llms.svg)](https://www.npmjs.com/package/docusaurus-plugin-llms)
[![GitHub Sponsors](https://img.shields.io/github/sponsors/rachfop?style=flat&logo=githubsponsors&label=Sponsor&labelColor=gray&color=pink)](https://github.com/sponsors/rachfop)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

This plugin generates LLM-friendly documentation from your Docusaurus site following the [llmstxt.org](https://llmstxt.org/) standard. It produces an `llms.txt` index of your content and an `llms-full.txt` file that combines every page into one document, so language models can consume your docs directly. It works with zero configuration and offers options to select, order, and clean the content it emits.

## Installation

To add the plugin to your project, run:

```bash
npm install docusaurus-plugin-llms --save-dev
```

Then register it in your Docusaurus configuration:

```js
module.exports = {
  // ... your existing Docusaurus config
  plugins: [
    'docusaurus-plugin-llms',
    // ... your other plugins
  ],
};
```

## Quick start

With the plugin registered, build your site as usual:

```bash
docusaurus build
```

The build writes `llms.txt` and `llms-full.txt` to your `build` directory alongside the rest of your site.

## Documentation

Full documentation lives at <https://rachfop.github.io/docusaurus-plugin-llms/>. The main sections are:

- [Getting started](https://rachfop.github.io/docusaurus-plugin-llms/getting-started): install the plugin and generate your first files.
- [Guides](https://rachfop.github.io/docusaurus-plugin-llms/guides/output-files): output files, document selection and ordering, custom LLM files, content cleaning, image URL rewriting, and more.
- [Configuration options reference](https://rachfop.github.io/docusaurus-plugin-llms/reference/configuration-options): every option the plugin accepts.
- [How it works](https://rachfop.github.io/docusaurus-plugin-llms/reference/how-it-works): the generation pipeline behind the plugin.

## Contribute

See the [contributing guide](https://rachfop.github.io/docusaurus-plugin-llms/contributing) for how to build the plugin and run its tests.

## License

This project is licensed under the MIT License.
