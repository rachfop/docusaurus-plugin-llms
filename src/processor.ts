/**
 * Document processing functions for the docusaurus-plugin-llms plugin
 */

import * as path from 'path';
import * as fs from 'fs/promises';
import matter from 'gray-matter';
import { minimatch } from 'minimatch';
import { DocInfo, DocsSection, PluginContext } from './types';
import { maskCodeSegments } from './content';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
import {
  readFile,
  extractTitle,
  cleanMarkdownContent,
  applyPathTransformations,
  resolvePartialImports,
  normalizePath,
  logger,
  getErrorMessage,
  isNonEmptyString,
  coerceFrontMatterString,
  stripPathNumberPrefixes,
  rewriteRelativeImageUrls,
  joinSiteUrl,
  joinSiteRelativeUrl,
  encodeUrlPathSegments,
  getSiteBasePath,
  stripSiteBasePath,
} from './utils';

/**
 * Docusaurus's blog file-name convention (plugin-content-blog
 * `parseBlogFileName`): a date in the path becomes `YYYY/MM/DD/` in the route.
 * The extension is optional so extensionless link paths parse too.
 */
const BLOG_DATE_FILENAME_REGEX =
  /^(?<folder>.*)(?<date>\d{4}[-/]\d{1,2}[-/]\d{1,2})[-/]?(?<text>.*?)(?:\/index)?(?:\.mdx?)?$/;

/**
 * The route Docusaurus gives a blog post without a frontmatter slug, relative
 * to the blog's routeBasePath ('2024-01-01-hello.md' → '2024/01/01/hello').
 * @param blogRelativePath - The post's path relative to the blog directory
 * @returns The route path, without leading or trailing slashes
 */
export function getBlogFileRoutePath(blogRelativePath: string): string {
  const match = BLOG_DATE_FILENAME_REGEX.exec(blogRelativePath);
  const routePath = match?.groups
    ? `${match.groups.date.replace(/-/g, '/')}/${match.groups.folder}${match.groups.text}`
    : blogRelativePath.replace(/(?:\/index)?(?:\.mdx?)?$/, '');
  return routePath.replace(/^\/+|\/+$/g, '');
}

/**
 * Whether Docusaurus treats a doc as its directory's category index
 * (plugin-content-docs `isCategoryIndex`): the file is named index, readme,
 * or after its parent directory, case-insensitively.
 * @param sectionRelativePath - The doc's path relative to its docs directory
 */
export function isCategoryIndexDoc(sectionRelativePath: string): boolean {
  const segments = sectionRelativePath.replace(/\.mdx?$/i, '').split('/');
  const fileName = segments[segments.length - 1].toLowerCase();
  const parentDir = segments.length >= 2 ? segments[segments.length - 2].toLowerCase() : undefined;
  return fileName === 'index' || fileName === 'readme' || fileName === parentDir;
}

/**
 * The route a doc's frontmatter `slug` or `id` gives it, relative to its docs
 * section's routeBasePath, following Docusaurus's `getSlug`: an absolute slug
 * is used as written; a relative slug, or an `id`, resolves against the file's
 * directory with number prefixes stripped. A category index ignores `id`.
 * @param sectionRelativePath - The doc's path relative to its docs directory
 * @param slug - Frontmatter slug
 * @param id - Frontmatter id
 * @returns The route path without leading or trailing slashes ('' for a
 *          section root), or undefined when neither field sets the route
 */
export function resolveDocSlugPath(
  sectionRelativePath: string,
  slug?: unknown,
  id?: unknown,
): string | undefined {
  const trimmedSlug = isNonEmptyString(slug) ? slug.trim() : '';
  if (trimmedSlug.startsWith('/')) {
    return trimmedSlug.replace(/^\/+|\/+$/g, '');
  }
  const base =
    trimmedSlug ||
    (isNonEmptyString(id) && !isCategoryIndexDoc(sectionRelativePath) ? id.trim() : '');
  if (!base) return undefined;
  const dirName = path.posix.dirname(sectionRelativePath);
  const parentDir = dirName === '.' ? '' : stripPathNumberPrefixes(dirName);
  return path.posix
    .join(parentDir || '.', base)
    .replace(/^\.$/, '')
    .replace(/^\/+|\/+$/g, '');
}

/**
 * Optional per-file settings for `processMarkdownFile`, accepted as a final
 * options argument. Provided as an object so new settings can be added
 * without extending the (already long) positional parameter list.
 */
export interface ProcessFileOptions {
  pathTransformation?: {
    ignorePaths?: string[];
    addPaths?: string[];
  };
  excludeImports?: boolean;
  removeDuplicateHeadings?: boolean;
  preserveComponents?: string[];
  resolvedUrl?: string;
  imageAssetMap?: Map<string, string[]>;
  outDir?: string;
  siteDir?: string;
  sectionPath?: string;
  isBlogFile?: boolean;
  includeBlog?: boolean;
  /**
   * The file to read the content from, when it differs from `filePath` (a
   * translated copy for the current locale). `filePath` still determines the
   * document's path and fallback URL.
   */
  contentFilePath?: string;
}

/**
 * Process a markdown file and extract its metadata and content
 * @param filePath - Path to the markdown file
 * @param baseDir - Base directory
 * @param siteUrl - Base URL of the site
 * @param pathPrefix - Path prefix for URLs (e.g., 'docs' or 'blog')
 * @param opts - Optional settings; see ProcessFileOptions. Accepts the
 *               legacy positional tail (pathTransformation, excludeImports,
 *               removeDuplicateHeadings, preserveComponents, resolvedUrl,
 *               imageAssetMap, outDir, siteDir, sectionPath) for callers
 *               written before the object form existed.
 * @returns Processed file data
 */
export async function processMarkdownFile(
  filePath: string,
  baseDir: string,
  siteUrl: string,
  pathPrefix: string = 'docs',
  ...rest: unknown[]
): Promise<DocInfo | null> {
  // Normalize the legacy positional tail into the options object.
  let opts: ProcessFileOptions = {};
  if (rest.length === 1 && isPlainObject(rest[0])) {
    opts = rest[0] as ProcessFileOptions;
  } else if (rest.length > 0) {
    opts = {
      pathTransformation: rest[0] as ProcessFileOptions['pathTransformation'],
      excludeImports: rest[1] as boolean | undefined,
      removeDuplicateHeadings: rest[2] as boolean | undefined,
      preserveComponents: rest[3] as string[] | undefined,
      resolvedUrl: rest[4] as string | undefined,
      imageAssetMap: rest[5] as Map<string, string[]> | undefined,
      outDir: rest[6] as string | undefined,
      siteDir: rest[7] as string | undefined,
      sectionPath: rest[8] as string | undefined,
    };
  }

  const {
    pathTransformation,
    excludeImports = false,
    removeDuplicateHeadings = false,
    preserveComponents = [],
    resolvedUrl,
    imageAssetMap,
    outDir,
    siteDir,
    sectionPath,
    isBlogFile = false,
    includeBlog = false,
    contentFilePath = filePath,
  } = opts;

  const content = await readFile(contentFilePath);
  const { data, content: markdownContent } = matter(content);

  // Skip draft files. Docusaurus validates `draft` as a Joi boolean with
  // conversion, so the string "true" in any letter case is a draft too.
  if (
    data.draft === true ||
    (typeof data.draft === 'string' && data.draft.toLowerCase() === 'true')
  ) {
    return null;
  }

  // YAML parses an unquoted numeric slug/id/title as a number; Docusaurus
  // coerces these to strings for routing, so mirror that before the string
  // guards below (otherwise a numeric slug is dropped and its route is lost).
  data.title = coerceFrontMatterString(data.title);
  data.slug = coerceFrontMatterString(data.slug);
  data.id = coerceFrontMatterString(data.id);
  // Same coercion as above: an unquoted numeric description (e.g.
  // `description: 2024`) would otherwise be silently dropped instead of
  // used as text.
  data.description = coerceFrontMatterString(data.description);

  // Validate and clean empty frontmatter fields
  // Empty strings should be treated as undefined to allow fallback logic
  if (data.title !== undefined && !isNonEmptyString(data.title)) {
    logger.warn(`Empty title in frontmatter for ${filePath}. Using fallback.`);
    data.title = undefined;
  }

  if (data.description !== undefined && !isNonEmptyString(data.description)) {
    data.description = undefined;
  }

  if (data.slug !== undefined && !isNonEmptyString(data.slug)) {
    data.slug = undefined;
  }

  if (data.id !== undefined && !isNonEmptyString(data.id)) {
    data.id = undefined;
  }

  // Resolve partial imports before processing. Code fences are masked first so
  // an `import` shown inside a code sample is left as written: partial
  // resolution treats only imports outside fences as real.
  const { masked, restore } = maskCodeSegments(markdownContent);
  const resolvedContent = restore(
    await resolvePartialImports(masked, contentFilePath, new Set(), siteDir),
  );

  const relativePath = path.relative(baseDir, filePath);
  // Convert to URL path format (replace backslashes with forward slashes on Windows)
  const normalizedPath = normalizePath(relativePath);

  let fullUrl: string;

  if (isNonEmptyString(resolvedUrl)) {
    // Use the actual resolved route from Docusaurus, preserving siteUrl's baseUrl.
    // Routes are written as Docusaurus builds them (spaces, accents), so
    // encode each segment for the link.
    fullUrl = joinSiteUrl(siteUrl, encodeUrlPathSegments(resolvedUrl));
  } else {
    // Fallback to the old path construction method
    // Convert .md extension to appropriate path
    const linkPathBase = normalizedPath.replace(/\.mdx?$/, '');

    // Handle index files specially. Anchored to the end of the path, and matched
    // case-insensitively including "readme", to follow Docusaurus's own
    // directory-index convention.
    let linkPath = linkPathBase.replace(/\/(index|readme)$/i, '');

    // linkPath is filesystem-relative while pathPrefix is a route, so strip
    // the section's own filesystem path first when the two differ.
    const cleanSectionPath = isNonEmptyString(sectionPath)
      ? sectionPath.replace(/^\/+|\/+$/g, '')
      : '';
    if (cleanSectionPath) {
      if (linkPath.startsWith(`${cleanSectionPath}/`)) {
        linkPath = linkPath.substring(`${cleanSectionPath}/`.length);
      } else if (linkPath === cleanSectionPath) {
        linkPath = '';
      }

      // Frontmatter slug/id and blog dates set the route the same way
      // Docusaurus does, so the fallback link points at the real page.
      const sectionRelativePath = normalizedPath.startsWith(`${cleanSectionPath}/`)
        ? normalizedPath.substring(`${cleanSectionPath}/`.length)
        : normalizedPath;
      if (isBlogFile) {
        linkPath = isNonEmptyString(data.slug)
          ? data.slug.trim().replace(/^\/+|\/+$/g, '')
          : getBlogFileRoutePath(sectionRelativePath);
      } else {
        linkPath = resolveDocSlugPath(sectionRelativePath, data.slug, data.id) ?? linkPath;
      }
    }

    // pathPrefix may carry a trailing slash (e.g. docsDir: 'foo/'); normalize it
    // so prefix matching and URL assembly never produce a doubled slash (#43).
    const cleanPrefix = pathPrefix ? pathPrefix.replace(/\/+$/, '') : pathPrefix;

    // linkPath might include the pathPrefix (e.g., "docs/api/core")
    // We need to remove the pathPrefix before applying transformations, then add it back later
    if (cleanPrefix && linkPath.startsWith(`${cleanPrefix}/`)) {
      linkPath = linkPath.substring(`${cleanPrefix}/`.length);
    } else if (cleanPrefix && linkPath === cleanPrefix) {
      linkPath = '';
    }

    // Apply path transformations to the clean link path (without pathPrefix)
    const transformedLinkPath = applyPathTransformations(linkPath, pathTransformation);

    // Also apply path transformations to the pathPrefix if it's not empty
    // This allows removing 'docs' from the path when specified in ignorePaths
    let transformedPathPrefix = cleanPrefix;
    if (
      cleanPrefix &&
      pathTransformation?.ignorePaths?.some((p) => p.replace(/\/+$/, '') === cleanPrefix)
    ) {
      transformedPathPrefix = '';
    }

    // Ensure path segments are URL-safe (already-encoded segments are kept)
    const encodedLinkPath = encodeUrlPathSegments(transformedLinkPath);

    // pathPart is relative to the baseUrl, which is always prepended: its
    // first segment can equal the baseUrl (baseUrl '/docs/', route base 'docs').
    const pathPart = [transformedPathPrefix, encodedLinkPath].filter(Boolean).join('/');
    fullUrl = joinSiteRelativeUrl(siteUrl, pathPart);
  }

  // Extract title
  const title = extractTitle(data, resolvedContent, filePath);

  // Get description from frontmatter or first paragraph
  let description = '';

  // First priority: Use frontmatter description if available
  if (isNonEmptyString(data.description)) {
    description = data.description;
  } else {
    // Second priority: Find the first non-heading paragraph. Fences are masked
    // so a blank line inside a code sample cannot split it into fragments that
    // read as paragraphs; each candidate is restored before it is tested, so a
    // paragraph merely starting with an inline code span still counts as prose.
    const { masked: maskedBody, restore: restoreBody } = maskCodeSegments(resolvedContent);
    const paragraphs = maskedBody.split('\n\n');
    for (const para of paragraphs) {
      const trimmedPara = restoreBody(para).trim();
      // Skip empty paragraphs, headings, and import/export statements
      const isImportOrExport = /^(import\s|export\s)/.test(trimmedPara);
      // Skip blocks that are structure rather than prose: a code fence, a JSX
      // or HTML element, an HTML comment, an admonition marker, a table row, a
      // standalone image. None reads as a page summary, and several (an
      // unbalanced ``` fence, a `|` row) also break the markdown of the TOC
      // line they would land in.
      const isNonProse = /^(```|~~~|<[A-Za-z!/]|\{\/\*|:::|\||!\[)/.test(trimmedPara);
      if (trimmedPara && !trimmedPara.startsWith('#') && !isImportOrExport && !isNonProse) {
        description = trimmedPara;
        break;
      }
    }

    // Third priority: If still no description, use the first heading's content
    // (from the masked body, so a `# comment` in a code sample never counts)
    if (!description) {
      const firstHeadingMatch = maskedBody.match(/^#\s+(.*?)$/m);
      if (firstHeadingMatch && firstHeadingMatch[1]) {
        description = restoreBody(firstHeadingMatch[1]).trim();
      }
    }
  }

  // Only remove heading markers at the beginning of descriptions or lines
  // This preserves # characters that are part of the content
  if (isNonEmptyString(description)) {
    // Original approach had issues with hashtags inside content
    // Fix: Only remove # symbols at the beginning of lines or description
    // that are followed by a space (actual heading markers)
    description = description.replace(/^(#+)\s+/gm, '');

    // Special handling for description frontmatter with heading markers
    if (isNonEmptyString(data.description) && data.description.startsWith('#')) {
      // If the description in frontmatter starts with a heading marker,
      // we should preserve it in the extracted description
      description = description.replace(/^#+\s+/, '');
    }

    // Preserve inline hashtags (not heading markers)
    // We don't want to treat hashtags in the middle of content as headings

    // Validate that the description doesn't contain markdown headings
    if (description.match(/^#+\s+/m)) {
      logger.warn(`Warning: Description for "${title}" may still contain heading markers`);
    }

    // Warn if the description contains HTML tags
    if (/<[^>]+>/g.test(description)) {
      logger.warn(`Warning: Description for "${title}" contains HTML tags`);
    }

    // Warn if the description is very long
    if (description.length > 500) {
      logger.warn(
        `Warning: Description for "${title}" is very long (${description.length} characters)`,
      );
    }
  }

  // Clean and process content (now with partials already resolved)
  const cleanedContent = cleanMarkdownContent(
    resolvedContent,
    excludeImports,
    removeDuplicateHeadings,
    preserveComponents,
  );

  // Rewrite relative image URLs to absolute build-output URLs when requested
  const finalContent =
    imageAssetMap && outDir
      ? await rewriteRelativeImageUrls(
          cleanedContent,
          contentFilePath,
          imageAssetMap,
          siteUrl,
          outDir,
          siteDir,
        )
      : cleanedContent;

  return {
    title,
    path: normalizedPath,
    url: fullUrl,
    content: finalContent,
    description: description || '',
    frontMatter: data,
    routeResolved: isNonEmptyString(resolvedUrl),
    // A docs section may share the blog directory; only posts the plugin was
    // asked to read as blog content escape version ownership.
    unversioned: isBlogFile && includeBlog,
  };
}

/** True when `route` is `base` itself or lies beneath it. */
function isRouteUnder(route: string, base: string): boolean {
  return route === base || route.startsWith(`${base}/`);
}

/**
 * Restrict a route list to the subtree owned by the current version.
 *
 * - With no prefix info (single-version default), returns routes unchanged.
 * - A non-empty `routePrefix` (e.g. '/stable') keeps only routes under it.
 * - The root version (empty prefix) drops routes owned by sibling versions,
 *   so its links don't resolve into a versioned subtree.
 *
 * Prefixes are relative to the site's baseUrl (`basePath`).
 */
function scopeRoutesToVersion(
  routesPaths: string[],
  basePath: string,
  routePrefix?: string,
  siblingPrefixes?: string[],
): string[] {
  const prefix = routePrefix ? routePrefix.replace(/\/+$/, '') : '';
  if (prefix) {
    return routesPaths.filter((route) => isRouteUnder(stripSiteBasePath(route, basePath), prefix));
  }

  const siblings = (siblingPrefixes ?? [])
    .map((sibling) => sibling.replace(/\/+$/, ''))
    .filter(Boolean);
  if (siblings.length === 0) return routesPaths;

  return routesPaths.filter((route) => {
    const relativeRoute = stripSiteBasePath(route, basePath);
    return !siblings.some((sibling) => isRouteUnder(relativeRoute, sibling));
  });
}

/**
 * Find the best matching route for a given path tail using suffix matching.
 * This avoids needing to know about version prefixes, baseUrl, or other
 * routing details — any route ending with the tail is a match.
 * When multiple routes match, the shortest is preferred (typically the
 * stable/non-versioned route over a versioned one like /nightly/...).
 */
function findMatchingRoute(routesPaths: string[], tail: string): string | undefined {
  const normalized = tail.toLowerCase().replace(/\/+$/, '');
  if (!normalized) return undefined;

  const matches = routesPaths.filter((route) => {
    const r = route.toLowerCase().replace(/\/+$/, '');
    return r === `/${normalized}` || r.endsWith(`/${normalized}`);
  });

  if (matches.length <= 1) return matches[0];
  return matches.sort((a, b) => a.length - b.length)[0];
}

/**
 * Collapse a trailing segment that matches its parent directory name.
 * Docusaurus treats such files as directory indices
 * (e.g. "generics/generics" → "generics", "API/API" → "API").
 */
function collapseMatchingTrailingSegment(urlPath: string): string {
  const segments = urlPath.split('/');
  if (segments.length >= 2) {
    const last = segments[segments.length - 1];
    const parent = segments[segments.length - 2];
    if (last.toLowerCase() === parent.toLowerCase()) {
      return segments.slice(0, -1).join('/');
    }
  }
  return urlPath;
}

/**
 * Resolve the URL for a document by matching its file path against
 * Docusaurus's resolved routes using suffix matching.
 *
 * An explicit `slug`/`id` in frontmatter is authoritative and is consulted
 * first (e.g. python_to_mojo.mdx with id: python-to-mojo, or `slug: "/"` for a
 * section root page). Only when no such override resolves does it fall back to
 * a filename-based heuristic: strip the docsDir prefix and file extension to
 * get a "tail" (e.g. "manual/get-started"), then find any route ending with
 * that tail. The heuristic naturally handles version prefixes (/nightly/...),
 * custom baseUrl, and routeBasePath, but is a suffix-match guess — hence
 * frontmatter takes precedence to avoid coincidental cross-file collisions.
 */
async function resolveDocumentUrl(
  filePath: string,
  baseDir: string,
  context: PluginContext,
  contentFilePath: string = filePath,
): Promise<string | undefined> {
  if (!context.routesPaths?.length) return undefined;

  // context.docsDir is only ever the first section's path, so find the
  // section that actually owns this file instead.
  const matchedSection = context.docsSections?.find((s) => {
    const abs = path.resolve(baseDir, s.path);
    return filePath.startsWith(abs + path.sep) || filePath.startsWith(abs + '/');
  });
  const { blogDir = 'blog', blogRouteBasePath = 'blog' } = context.options;
  const isBlogFile = !matchedSection && filePath.startsWith(path.join(baseDir, blogDir) + path.sep);
  const sectionFsPath = (matchedSection?.path ?? (isBlogFile ? blogDir : context.docsDir)).replace(
    /^\/+|\/+$/g,
    '',
  );

  // In multi-version mode, restrict matching to routes owned by this version so
  // links resolve within the correct subtree (e.g. a 'stable' doc links to
  // /stable/... and the root version's links avoid versioned subtrees). Blog
  // posts aren't versioned, so they match the blog's routes in any version.
  const basePath = getSiteBasePath(context.siteUrl);
  let scopedRoutes = isBlogFile
    ? context.routesPaths
    : scopeRoutesToVersion(
        context.routesPaths,
        basePath,
        context.routePrefix,
        context.siblingPrefixes,
      );

  // The section's root route, relative to the baseUrl. Routes beneath it
  // belong to this section; the blog isn't versioned.
  const cleanBlogBase = blogRouteBasePath.replace(/^\/+|\/+$/g, '');
  const cleanSectionBase = isBlogFile
    ? cleanBlogBase
    : (matchedSection?.routeBasePath ?? '').replace(/^\/+|\/+$/g, '');
  const versionPrefix = context.routePrefix ? context.routePrefix.replace(/^\/+|\/+$/g, '') : '';
  const sectionBase = `/${[isBlogFile ? '' : versionPrefix, cleanSectionBase].filter(Boolean).join('/')}`;
  const isUnderSectionBase = (r: string) =>
    isRouteUnder(stripSiteBasePath(r, basePath), sectionBase);

  // A docs file never takes a blog route: drop routes under the blog's
  // routeBasePath (unless this section itself lives there).
  const blogBase = `/${cleanBlogBase}`;
  if (!isBlogFile && cleanBlogBase && !isRouteUnder(sectionBase, blogBase)) {
    scopedRoutes = scopedRoutes.filter(
      (r) => !isRouteUnder(stripSiteBasePath(r, basePath), blogBase),
    );
  }

  // Restrict to this file's own section (or the blog), so a same-named file
  // elsewhere (e.g. two docsDir entries each with a faq.md) can't suffix-match
  // this file's tail and steal its route. A single docs section may have its
  // routeBasePath defaulted to its filesystem path (a plain string docsDir),
  // which doesn't necessarily reflect the real route, so its routes under that
  // base are searched first and the remaining routes after them.
  const isStrictlyScoped =
    isBlogFile || (context.docsSections?.length ?? 0) > 1 || context.strictRouteScope === true;
  const routeLists: string[][] = [];
  if (sectionBase === '/') {
    routeLists.push(scopedRoutes);
  } else if (isStrictlyScoped) {
    routeLists.push(scopedRoutes.filter(isUnderSectionBase));
  } else {
    routeLists.push(scopedRoutes.filter(isUnderSectionBase), scopedRoutes);
  }
  if (!routeLists.some((routes) => routes.length)) return undefined;

  const findRootRoute = (): string | undefined => {
    for (const routes of routeLists) {
      const rootMatch = routes.find(
        (r) => stripSiteBasePath(r.replace(/\/+$/, '') || '/', basePath) === sectionBase,
      );
      if (rootMatch) return rootMatch;
    }
    return undefined;
  };

  // The file's path relative to its section, and the "tail" Docusaurus derives
  // its route from: extension dropped and directory indices routed at the
  // parent directory. `isCategoryIndex` matches the file name lowercased
  // against "index", "readme" and the parent directory's name, so INDEX.md and
  // README.md are indices too.
  const relative = normalizePath(path.relative(baseDir, filePath));
  const sectionRelative =
    sectionFsPath && relative.startsWith(`${sectionFsPath}/`)
      ? relative.substring(`${sectionFsPath}/`.length)
      : relative;
  const tail = sectionRelative.replace(/\.mdx?$/, '').replace(/(^|\/)(index|readme)$/i, '');

  // An explicit `slug`/`id` in frontmatter unambiguously declares the document's
  // real route, so it must take priority over the filename-tail heuristic below.
  // The heuristic is a suffix-match guess against *every* route and can otherwise
  // coincidentally steal an unrelated document's route (most damagingly for
  // `slug: "/"` root pages, whose bare filename tail can end up matching some
  // other file's nested route). Checking frontmatter first prevents that.
  const overrideTails: string[] = [];
  try {
    const content = await readFile(contentFilePath);
    const { data } = matter(content);
    const slug = coerceFrontMatterString(data.slug);
    const id = coerceFrontMatterString(data.id);

    // Root slug (slug: "/") — the page is at the root of its section.
    if (isNonEmptyString(slug) && /^\/+$/.test(slug.trim())) {
      return findRootRoute() ?? sectionBase;
    }

    if (isBlogFile) {
      // A blog slug is relative to the blog's routeBasePath, wherever the
      // file lives.
      if (isNonEmptyString(slug)) overrideTails.push(slug.trim().replace(/^\/+|\/+$/g, ''));
    } else {
      // Slug first, then id, each resolved the way Docusaurus resolves it.
      for (const override of [
        resolveDocSlugPath(sectionRelative, slug),
        resolveDocSlugPath(sectionRelative, undefined, id),
      ]) {
        if (isNonEmptyString(override)) overrideTails.push(override);
      }
    }
  } catch {
    // Frontmatter read failed or absent; fall through to filename-based matching.
  }

  // A section-root index (e.g. docs/index.md) routes at the section root.
  if (!tail && !overrideTails.length) {
    return findRootRoute();
  }

  // Fall back to the filename-derived tail heuristic: build candidate tails
  // (blog date path, numbered-prefix-stripped, original, directory-collapsed)
  // and suffix-match.
  const tails = new Set<string>();
  if (isBlogFile) tails.add(getBlogFileRoutePath(sectionRelative));
  const collapsed = collapseMatchingTrailingSegment(tail);
  // Docusaurus strips number prefixes from a filename-derived ID, so the
  // stripped tails come first: a raw `01-intro` route can belong to another
  // doc whose explicit id is `01-intro`. The raw tails come last: a route that
  // keeps the prefix (`/docs/01-intro` with no `/docs/intro` route) is matched
  // only by the unstripped tail.
  tails.add(stripPathNumberPrefixes(tail));
  // A number-prefixed file named after its folder (02-api/02-api.md) routes
  // at the stripped folder name.
  tails.add(stripPathNumberPrefixes(collapsed));
  tails.add(tail);
  tails.add(collapsed);
  tails.delete('');

  for (const routes of routeLists) {
    for (const t of [...overrideTails, ...tails]) {
      const match = findMatchingRoute(routes, t);
      if (match) return match;
    }
  }

  return undefined;
}

/**
 * The file Docusaurus renders for a source file in the current locale: the
 * translated copy at the same relative path under the matching localized
 * directory when it exists, otherwise the source file itself.
 * @param filePath - Absolute path of the source file
 * @param context - Plugin context carrying the locale's localized directories
 */
async function getLocalizedFilePath(filePath: string, context: PluginContext): Promise<string> {
  const dirs = context.localizedDirs ?? [];
  const match = dirs.find(({ sourceDir }) => filePath.startsWith(sourceDir + path.sep));
  if (!match) return filePath;
  const localizedFile = path.join(match.localizedDir, path.relative(match.sourceDir, filePath));
  try {
    await fs.access(localizedFile);
    return localizedFile;
  } catch {
    return filePath;
  }
}

/**
 * Process files based on include patterns, ignore patterns, and ordering
 * @param context - Plugin context
 * @param allFiles - All available files
 * @param includePatterns - Patterns for files to include
 * @param ignorePatterns - Patterns for files to ignore
 * @param orderPatterns - Patterns for ordering files
 * @param includeUnmatched - Whether to include unmatched files
 * @returns Processed files
 */
/**
 * Helper function to check if a file matches a pattern
 * Tries matching against multiple path variants for better usability
 */
function matchesPattern(
  file: string,
  pattern: string,
  siteDir: string,
  docsDir: string,
  docsSections?: DocsSection[],
): boolean {
  const minimatchOptions = { matchBase: true };

  // Get site-relative path (e.g., "docs/quickstart/file.md")
  const siteRelativePath = normalizePath(path.relative(siteDir, file));

  // Try matching against site-relative path
  if (minimatch(siteRelativePath, pattern, minimatchOptions)) {
    return true;
  }

  // Get docs-relative path (e.g., "quickstart/file.md") against every
  // configured section, not just the first.
  const resolvedFile = path.resolve(file);
  const sectionPaths = docsSections?.length ? docsSections.map((s) => s.path) : [docsDir];

  return sectionPaths.some((sectionPath) => {
    const docsBaseDir = path.resolve(path.join(siteDir, sectionPath));
    if (!resolvedFile.startsWith(docsBaseDir)) return false;
    const docsRelativePath = normalizePath(path.relative(docsBaseDir, resolvedFile));
    return minimatch(docsRelativePath, pattern, minimatchOptions);
  });
}

export async function processFilesWithPatterns(
  context: PluginContext,
  allFiles: string[],
  includePatterns: string[] = [],
  ignorePatterns: string[] = [],
  orderPatterns: string[] = [],
  includeUnmatched: boolean = false,
): Promise<DocInfo[]> {
  const { siteDir, siteUrl, docsDir, docsSections } = context;
  const { blogDir = 'blog', blogRouteBasePath = 'blog' } = context.options;

  // Filter files based on include patterns
  let filteredFiles = allFiles;

  if (includePatterns.length > 0) {
    filteredFiles = allFiles.filter((file) => {
      return includePatterns.some((pattern) =>
        matchesPattern(file, pattern, siteDir, docsDir, docsSections),
      );
    });
  }

  // Apply ignore patterns
  if (ignorePatterns.length > 0) {
    filteredFiles = filteredFiles.filter((file) => {
      return !ignorePatterns.some((pattern) =>
        matchesPattern(file, pattern, siteDir, docsDir, docsSections),
      );
    });
  }

  // Order files according to orderPatterns
  let filesToProcess: string[] = [];

  if (orderPatterns.length > 0) {
    const matchedFiles = new Set<string>();

    // Process files according to orderPatterns
    for (const pattern of orderPatterns) {
      const matchingFiles = filteredFiles.filter((file) => {
        return (
          matchesPattern(file, pattern, siteDir, docsDir, docsSections) && !matchedFiles.has(file)
        );
      });

      for (const file of matchingFiles) {
        filesToProcess.push(file);
        matchedFiles.add(file);
      }
    }

    // Add remaining files if includeUnmatched is true
    if (includeUnmatched) {
      const remainingFiles = filteredFiles.filter((file) => !matchedFiles.has(file));
      filesToProcess.push(...remainingFiles);
    }
  } else {
    filesToProcess = filteredFiles;
  }

  // Process files in parallel using Promise.allSettled
  const results = await Promise.allSettled(
    filesToProcess.map(async (filePath) => {
      try {
        const baseDir = siteDir;
        // Directory-boundary match: a plain substring test would also fire
        // for sibling sections whose path merely starts with the blog dir
        // name (e.g. a 'blog-api' docs section vs blogDir 'blog').
        const isBlogFile = filePath.startsWith(path.join(siteDir, blogDir) + path.sep);

        // Determine which section this file belongs to
        let pathPrefix: string;
        let sectionLabel: string | undefined;
        // The section's filesystem path, as opposed to pathPrefix (its route).
        let sectionFsPath: string | undefined;

        if (isBlogFile) {
          pathPrefix = blogRouteBasePath;
          sectionFsPath = blogDir;
          // With several docs sections, llms.txt groups links under section
          // headings, so blog posts get a heading of their own.
          if (context.docsSections && context.docsSections.length > 1) {
            sectionLabel = 'Blog';
          }
        } else if (context.docsSections && context.docsSections.length > 0) {
          const matchedSection = context.docsSections.find((s) => {
            const sectionDir = path.join(siteDir, s.path);
            return (
              filePath.startsWith(sectionDir + path.sep) || filePath.startsWith(sectionDir + '/')
            );
          });

          if (matchedSection) {
            pathPrefix = matchedSection.routeBasePath;
            sectionFsPath = matchedSection.path;
            if (context.docsSections.length > 1) {
              sectionLabel = matchedSection.label || matchedSection.path;
            }
          } else {
            pathPrefix = docsDir;
          }
        } else {
          pathPrefix = docsDir;
        }

        const contentFilePath = await getLocalizedFilePath(filePath, context);
        const resolvedUrl = await resolveDocumentUrl(filePath, baseDir, context, contentFilePath);

        if (resolvedUrl) {
          logger.verbose(`Resolved URL for ${path.basename(filePath)}: ${resolvedUrl}`);
        }

        const docInfo = await processMarkdownFile(filePath, baseDir, siteUrl, pathPrefix, {
          pathTransformation: context.options.pathTransformation,
          excludeImports: context.options.excludeImports || false,
          removeDuplicateHeadings: context.options.removeDuplicateHeadings || false,
          preserveComponents: context.options.preserveComponents || [],
          resolvedUrl,
          imageAssetMap: context.imageAssetMap,
          outDir: context.options.rewriteImageUrls ? context.outDir : undefined,
          siteDir,
          sectionPath: sectionFsPath,
          isBlogFile,
          includeBlog: context.options.includeBlog,
          contentFilePath,
        });

        if (docInfo && sectionLabel) {
          docInfo.section = sectionLabel;
        }

        return docInfo;
      } catch (err: unknown) {
        logger.warn(`Error processing ${filePath}: ${getErrorMessage(err)}`);
        return null;
      }
    }),
  );

  // Filter successful results and non-null DocInfo objects
  const processedDocs = results
    .filter(
      (r): r is PromiseFulfilledResult<DocInfo | null> =>
        r.status === 'fulfilled' && r.value !== null,
    )
    .map((r) => r.value as DocInfo);

  return processedDocs;
}
