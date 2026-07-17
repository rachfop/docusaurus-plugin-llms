// @ts-check
const config = {
  title: 'docusaurus-plugin-llms',
  tagline: 'Generate LLM-friendly documentation for Docusaurus, following the llmstxt.org standard',
  favicon: 'img/favicon.ico',
  url: 'https://rachfop.github.io',
  baseUrl: '/docusaurus-plugin-llms/',
  organizationName: 'rachfop',
  projectName: 'docusaurus-plugin-llms',
  onBrokenLinks: 'throw',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.js'),
          editUrl: 'https://github.com/rachfop/docusaurus-plugin-llms/tree/main/website/',
        },
        blog: false,
        theme: { customCss: require.resolve('./src/css/custom.css') },
      },
    ],
  ],
  plugins: [
    [
      'docusaurus-plugin-llms',
      {
        generateLLMsTxt: true,
        generateLLMsFullTxt: true,
        generateMarkdownFiles: true,
        title: 'docusaurus-plugin-llms',
        description: 'Generate LLM-friendly documentation for Docusaurus.',
      },
    ],
  ],
  themeConfig: {
    navbar: {
      title: 'docusaurus-plugin-llms',
      items: [
        { type: 'docSidebar', sidebarId: 'docsSidebar', position: 'left', label: 'Docs' },
        { href: 'https://github.com/rachfop/docusaurus-plugin-llms', label: 'GitHub', position: 'right' },
        { href: 'https://www.npmjs.com/package/docusaurus-plugin-llms', label: 'npm', position: 'right' },
      ],
    },
    footer: { style: 'dark', links: [], copyright: `Copyright © ${new Date().getFullYear()} Patrick Rachford. MIT License.` },
  },
};
module.exports = config;
