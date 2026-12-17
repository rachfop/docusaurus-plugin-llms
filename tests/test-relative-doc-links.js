/**
 * Regression tests for issue #97: relative links between docs must resolve to
 * the target page's generated markdown URL in per-page files and llms-full.txt.
 *
 * Run with: node tests/test-relative-doc-links.js
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const plugin = require('../lib/index').default;
const { rewriteRelativeDocLinks } = require('../lib/links');

let passed = 0;
let failed = 0;

const INDEX_BODY = `---
title: Section
description: Section index.
---

# Section

[Child](./child.md)
[Child anchor](./child.md#install)
[Other](../other.mdx "Other page")
[Extensionless](./child)
[API](./api(v2).md)
[User](./user's.md)
[![Build status](./badge.svg)](./child.md)
[See the [install] steps](./child.md)
[Child query](./child.md?view=full)
[Missing](./missing.md)
[External](https://example.org/child.md)
![Diagram](./diagram.png)

> [Quoted child][quoted]
>
> [quoted]: ./child.md
>
>     [Quoted code](./child.md)
>
>     [quoted-code]: ./child.md

    [Indented code](./child.md)

- A list item whose paragraph continues below.

    [List paragraph](./child.md)

Some wrapped paragraph text
    continued with [Wrapped](./child.md).

[^1]: ./child.md is the entry point.

\`[Inline code](./child.md)\`

\`\`\`md
[Fenced code](./child.md)
\`\`\`

[Child by reference][child]

[child]: ./child.md
`;

function makeSite(useRelativeUrls, extraOptions = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-llms-doc-links-'));
  const outDir = path.join(tmpDir, 'out');
  fs.mkdirSync(path.join(tmpDir, 'docs', 'section'), { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'docs', 'section', 'index.md'), INDEX_BODY);
  fs.writeFileSync(
    path.join(tmpDir, 'docs', 'section', 'child.md'),
    '---\ntitle: Child\ndescription: Child page.\n---\n\n# Child\n\n## Install\n\nChild body.',
  );
  fs.writeFileSync(
    path.join(tmpDir, 'docs', 'other.mdx'),
    '---\ntitle: Other\ndescription: Other page.\n---\n\n# Other\n\nOther body.',
  );
  for (const [file, title] of [
    ['api(v2).md', 'API'],
    ["user's.md", 'User'],
  ]) {
    fs.writeFileSync(
      path.join(tmpDir, 'docs', 'section', file),
      `---\ntitle: ${title}\ndescription: ${title} page.\n---\n\n# ${title}\n\n${title} body.`,
    );
  }
  fs.writeFileSync(
    path.join(tmpDir, 'docs', 'description.md'),
    '---\ntitle: Description\n---\n\n# Description\n\n[Child](./section/child.md)\n\nMore detail.',
  );

  const p = plugin(
    {
      siteDir: tmpDir,
      siteConfig: {
        title: 'Test',
        tagline: 'Test docs',
        url: 'https://example.com',
        baseUrl: '/',
        // CommonMark parsing, so the indented code samples above are code.
        markdown: { format: 'md' },
      },
      outDir,
    },
    { generateMarkdownFiles: true, useRelativeUrls, ...extraOptions },
  );
  return { tmpDir, outDir, p };
}

async function testRelativeDocLinks(useRelativeUrls) {
  const name = useRelativeUrls
    ? 'Relative doc links become site-relative markdown URLs'
    : 'Relative doc links become absolute markdown URLs';
  const { tmpDir, outDir, p } = makeSite(useRelativeUrls);
  const prefix = useRelativeUrls ? '' : 'https://example.com';
  try {
    await p.postBuild({
      routesPaths: [
        '/',
        '/section',
        '/section/child',
        '/section/api(v2)',
        "/section/user's",
        '/other',
        '/description',
      ],
    });

    const page = fs.readFileSync(path.join(outDir, 'section.md'), 'utf8');
    const full = fs.readFileSync(path.join(outDir, 'llms-full.txt'), 'utf8');
    for (const [label, content] of [
      ['per-page markdown', page],
      ['llms-full.txt', full],
    ]) {
      assert.ok(
        content.includes(`[Child](${prefix}/section/child.md)`),
        `${label} rewrites the index-page child link:\n${content}`,
      );
      assert.ok(
        content.includes(`[Child anchor](${prefix}/section/child.md#install)`),
        `${label} preserves the anchor`,
      );
      assert.ok(
        content.includes(`[Other](${prefix}/other.md "Other page")`),
        `${label} resolves a parent-directory .mdx link and preserves its title`,
      );
      assert.ok(
        content.includes(`[Extensionless](${prefix}/section/child.md)`),
        `${label} resolves an extensionless doc link`,
      );
      assert.ok(
        content.includes(`[API](${prefix}/section/api(v2).md)`),
        `${label} resolves balanced parentheses in a destination`,
      );
      assert.ok(
        content.includes(`[User](${prefix}/section/user's.md)`),
        `${label} resolves an apostrophe in a destination`,
      );
      assert.ok(
        content.includes(`[![Build status](./badge.svg)](${prefix}/section/child.md)`),
        `${label} rewrites a link that wraps an image`,
      );
      assert.ok(
        content.includes(`[See the [install] steps](${prefix}/section/child.md)`),
        `${label} rewrites link text with nested brackets`,
      );
      assert.ok(
        content.includes(`[Child query](${prefix}/section/child.md?view=full)`),
        `${label} preserves a query string`,
      );
      assert.ok(
        content.includes(`[Wrapped](${prefix}/section/child.md)`),
        `${label} rewrites a link on an indented paragraph continuation`,
      );
      assert.ok(
        content.includes('[^1]: ./child.md is the entry point.'),
        `${label} keeps a footnote definition unchanged`,
      );
      assert.ok(
        content.includes(`> [quoted]: ${prefix}/section/child.md`),
        `${label} rewrites a blockquoted reference definition`,
      );
      assert.ok(
        content.includes('    [Indented code](./child.md)'),
        `${label} keeps indented code unchanged`,
      );
      assert.ok(
        content.includes('>     [Quoted code](./child.md)'),
        `${label} keeps blockquoted indented code unchanged`,
      );
      assert.ok(
        content.includes('>     [quoted-code]: ./child.md'),
        `${label} keeps a blockquoted indented reference definition unchanged`,
      );
      assert.ok(
        content.includes(`[List paragraph](${prefix}/section/child.md)`),
        `${label} rewrites a link in a list item's indented paragraph`,
      );
      assert.ok(
        content.includes(`[child]: ${prefix}/section/child.md`),
        `${label} rewrites a reference definition`,
      );
      assert.ok(content.includes('[Missing](./missing.md)'), `${label} keeps unresolved links`);
      assert.ok(
        content.includes('[External](https://example.org/child.md)'),
        `${label} keeps external links`,
      );
      assert.ok(content.includes('![Diagram](./diagram.png)'), `${label} keeps image references`);
      assert.ok(
        content.includes('`[Inline code](./child.md)`'),
        `${label} keeps inline code unchanged`,
      );
      assert.ok(
        content.includes('[Fenced code](./child.md)'),
        `${label} keeps fenced code unchanged`,
      );
    }

    const descriptionPage = fs.readFileSync(path.join(outDir, 'description.md'), 'utf8');
    const rewrittenDescription = `[Child](${prefix}/section/child.md)`;
    assert.ok(
      descriptionPage.includes(`> ${rewrittenDescription}`),
      'the auto-extracted description uses the rewritten link',
    );
    assert.strictEqual(
      descriptionPage.split(rewrittenDescription).length - 1,
      1,
      'the rewritten description paragraph is not duplicated in the body',
    );
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testCustomFilesShareTargets() {
  const name = 'Custom files resolve targets introduced by later custom selections';
  const { tmpDir, outDir, p } = makeSite(false, {
    generateLLMsTxt: false,
    generateLLMsFullTxt: false,
    customLLMFiles: [
      {
        filename: 'intro.txt',
        includePatterns: ['docs/section/index.md'],
        fullContent: true,
      },
      {
        filename: 'all.txt',
        includePatterns: ['docs/section/*.md'],
        fullContent: true,
      },
    ],
  });
  try {
    await p.postBuild({ routesPaths: ['/', '/section', '/section/child'] });
    for (const file of ['section.md', 'intro.txt', 'all.txt']) {
      const content = fs.readFileSync(path.join(outDir, file), 'utf8');
      assert.ok(
        content.includes('[Child](https://example.com/section/child.md)'),
        `${file} uses the shared target map:\n${content}`,
      );
    }
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testStandardLinksResolveCustomTargets() {
  const name = 'Standard outputs resolve links to pages a custom selection generates';
  const { tmpDir, outDir, p } = makeSite(false, {
    includeOrder: ['docs/section/index.md'],
    includeUnmatchedLast: false,
    customLLMFiles: [
      {
        filename: 'child.txt',
        includePatterns: ['docs/section/child.md'],
        fullContent: true,
      },
    ],
  });
  try {
    await p.postBuild({ routesPaths: ['/', '/section', '/section/child', '/other'] });

    const listed = fs.readFileSync(path.join(outDir, 'llms.txt'), 'utf8');
    assert.ok(
      listed.includes('(https://example.com/section.md)'),
      `llms.txt lists the ordered page:\n${listed}`,
    );
    assert.ok(
      !listed.includes('other.md'),
      'llms.txt lists only the ordered page, matching includeOrder',
    );

    const full = fs.readFileSync(path.join(outDir, 'llms-full.txt'), 'utf8');
    assert.ok(
      !full.includes('Other body.'),
      'llms-full.txt holds only the ordered page, matching includeOrder',
    );
    assert.ok(
      full.includes('[Child](https://example.com/section/child.md)'),
      `llms-full.txt links to the markdown file the custom selection generates:\n${full}`,
    );
    const page = fs.readFileSync(path.join(outDir, 'section.md'), 'utf8');
    assert.ok(
      page.includes('[Child](https://example.com/section/child.md)'),
      'the ordered page links to the custom selection target',
    );
    assert.ok(
      fs.existsSync(path.join(outDir, 'section/child.md')),
      'the custom selection still generates its markdown file',
    );
    assert.ok(fs.existsSync(path.join(outDir, 'child.txt')), 'the custom LLM file is written');
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testDocsOutsideSiteRoot() {
  const name = 'Links resolve when the docs directory sits outside the site root';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-llms-external-docs-'));
  const outDir = path.join(tmpDir, 'out');
  try {
    fs.mkdirSync(outDir, { recursive: true });
    const { generateIndividualMarkdownFiles } = require('../lib/generator');
    const docs = [
      {
        title: 'Index',
        path: '../docs/index.md',
        url: 'https://example.com/docs',
        content: '[Child](./child.md)',
        description: 'Index description.',
      },
      {
        title: 'Child',
        path: '../docs/child.md',
        url: 'https://example.com/docs/child',
        content: 'Child body.',
        description: 'Child description.',
      },
    ];
    await generateIndividualMarkdownFiles(docs, outDir, 'https://example.com', '../docs');
    const page = fs.readFileSync(path.join(outDir, 'docs.md'), 'utf8');
    assert.ok(
      page.includes('[Child](https://example.com/docs/child.md)'),
      `the external doc's link is rewritten:\n${page}`,
    );
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const UNIT_TARGETS = new Map([
  ['docs/a.md', 'https://example.com/a.md'],
  ['docs/b.md', 'https://example.com/b.md'],
  ['docs/c.md', 'https://example.com/c.md'],
]);
const rewriteUnit = (content, mdx = false, sourcePath = 'docs/page.md') =>
  rewriteRelativeDocLinks(content, sourcePath, UNIT_TARGETS, false, mdx);

function unitTest(name, fn) {
  try {
    fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  }
}

function testIndentationEdgeCases() {
  for (const mdx of [false, true]) {
    const mode = mdx ? 'MDX' : 'CommonMark';

    unitTest(`${mode}: sibling items of a list nested with four spaces are rewritten`, () => {
      const output = rewriteUnit(
        '- Parent item:\n    - [A](./a.md)\n    - [B](./b.md)\n    - [C](./c.md)\n',
        mdx,
      );
      assert.strictEqual(
        output,
        '- Parent item:\n' +
          '    - [A](https://example.com/a.md)\n' +
          '    - [B](https://example.com/b.md)\n' +
          '    - [C](https://example.com/c.md)\n',
      );
    });

    unitTest(`${mode}: a list nested with two spaces is rewritten`, () => {
      const output = rewriteUnit('- Parent item:\n  - [A](./a.md)\n  - [B](./b.md)\n', mdx);
      assert.strictEqual(
        output,
        '- Parent item:\n  - [A](https://example.com/a.md)\n  - [B](https://example.com/b.md)\n',
      );
    });

    unitTest(`${mode}: indented text inside an HTML block is rewritten`, () => {
      const output = rewriteUnit(
        '<details>\n<summary>Q</summary>\n<div>\n    Text with a [link](./a.md).\n</div>\n</details>\n',
        mdx,
      );
      assert.ok(output.includes('    Text with a [link](https://example.com/a.md).'), output);
    });

    unitTest(`${mode}: fenced code and inline code stay unchanged`, () => {
      const input =
        '```md\n[Fenced](./a.md)\n    [Indented fenced](./b.md)\n```\n\n' +
        '~~~\n[Tilde](./a.md)\n~~~\n\n' +
        'Text with `[Inline](./c.md)` code.\n';
      assert.strictEqual(rewriteUnit(input, mdx), input);
    });
  }

  unitTest('MDX: indented text inside JSX after a blank line is rewritten', () => {
    const output = rewriteUnit(
      '<FaqItem question="Q">\n\n    <div>\n    Text with a [link](./a.md).\n    </div>\n\n</FaqItem>\n',
      true,
    );
    assert.ok(output.includes('    Text with a [link](https://example.com/a.md).'), output);
  });

  unitTest('MDX: an indented paragraph after a blank line is rewritten', () => {
    const output = rewriteUnit('Intro.\n\n    [Indented](./a.md)\n', true);
    assert.strictEqual(output, 'Intro.\n\n    [Indented](https://example.com/a.md)\n');
  });

  unitTest('CommonMark: a real indented code block stays unchanged', () => {
    for (const input of [
      'Intro.\n\n    [Indented code](./a.md)\n',
      '<div>\n\n    [Code after an HTML block](./a.md)\n',
      '- Parent item:\n\n          [Code in a list item](./a.md)\n',
      '- Parent item:\n    - Child\n\n            [Code in a nested item](./a.md)\n',
    ]) {
      assert.strictEqual(rewriteUnit(input), input);
    }
  });
}

/**
 * The site's markdown.format decides per document whether indented text can
 * be code: "mdx" (the Docusaurus default) never, "detect" only in .md files.
 */
async function testMarkdownFormat(format) {
  const name = `markdown.format ${format ?? '(default)'} decides indented code per document`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-llms-doc-links-format-'));
  const outDir = path.join(tmpDir, 'out');
  fs.mkdirSync(path.join(tmpDir, 'docs'), { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  const body = (title) =>
    `---\ntitle: ${title}\ndescription: ${title} page.\n---\n\n# ${title}\n\n` +
    'Intro paragraph.\n\n    [Indented](./target.md)\n\n' +
    '```md\n[Fenced](./target.md)\n```\n\n`[Inline](./target.md)`\n';
  fs.writeFileSync(path.join(tmpDir, 'docs', 'plain.md'), body('Plain'));
  fs.writeFileSync(path.join(tmpDir, 'docs', 'rich.mdx'), body('Rich'));
  fs.writeFileSync(
    path.join(tmpDir, 'docs', 'target.md'),
    '---\ntitle: Target\ndescription: Target page.\n---\n\n# Target\n\nTarget body.',
  );
  const siteConfig = {
    title: 'Test',
    tagline: 'Test docs',
    url: 'https://example.com',
    baseUrl: '/',
    ...(format ? { markdown: { format } } : {}),
  };
  try {
    const p = plugin({ siteDir: tmpDir, siteConfig, outDir }, { generateMarkdownFiles: true });
    await p.postBuild({ routesPaths: ['/plain', '/rich', '/target'] });
    const full = fs.readFileSync(path.join(outDir, 'llms-full.txt'), 'utf8');
    for (const [file, parsedAsMdx] of [
      ['plain.md', format !== 'md' && format !== 'detect'],
      ['rich.md', format !== 'md'],
    ]) {
      const page = fs.readFileSync(path.join(outDir, file), 'utf8');
      for (const [label, content] of [
        [file, page],
        ['llms-full.txt', full],
      ]) {
        const rewritten = content.includes('    [Indented](https://example.com/target.md)');
        if (label === file) {
          assert.strictEqual(
            rewritten,
            parsedAsMdx,
            `${file}: indented link ${parsedAsMdx ? 'rewritten' : 'kept'}:\n${content}`,
          );
        }
        assert.ok(content.includes('[Fenced](./target.md)'), `${label} keeps fenced code`);
        assert.ok(content.includes('`[Inline](./target.md)`'), `${label} keeps inline code`);
      }
    }
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (error) {
    console.log(`  FAIL: ${name}\n     ${error.message}`);
    failed++;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  console.log('Testing relative documentation links (#97)...\n');
  await testRelativeDocLinks(false);
  await testRelativeDocLinks(true);
  await testCustomFilesShareTargets();
  await testStandardLinksResolveCustomTargets();
  await testDocsOutsideSiteRoot();
  testIndentationEdgeCases();
  for (const format of [undefined, 'mdx', 'md', 'detect']) await testMarkdownFormat(format);
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
