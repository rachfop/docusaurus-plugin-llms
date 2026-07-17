// @ts-check
/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'introduction',
    'getting-started',
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/output-files',
        'guides/selecting-and-ordering',
        'guides/sections-and-blog',
        'guides/custom-llm-files',
        'guides/content-cleaning',
        'guides/image-url-rewriting',
        'guides/root-content-and-frontmatter',
        'guides/partials',
        'guides/large-sites',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      items: ['reference/configuration-options', 'reference/how-it-works'],
    },
    'best-practices',
    'contributing',
  ],
};
module.exports = sidebars;
