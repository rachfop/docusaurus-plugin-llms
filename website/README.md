# Documentation site

This directory holds the [Docusaurus](https://docusaurus.io/) site published to
https://rachfop.github.io/docusaurus-plugin-llms/. It dogfoods the plugin: each
build generates `llms.txt` and `llms-full.txt` from these docs.

## Local development

```bash
npm ci        # install dependencies
npm start     # serve with hot reload at http://localhost:3000
npm run build # production build into ./build (also generates the llms.txt files)
```

## Deployment

Deployment is automated by `.github/workflows/deploy-docs.yml` on every push to
`main`. There's no manual deploy step. See the
[Contributing page](https://rachfop.github.io/docusaurus-plugin-llms/contributing)
for more.
