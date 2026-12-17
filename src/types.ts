/**
 * Type definitions for the docusaurus-plugin-llms plugin
 */

/**
 * Interface for a documentation section (used when docsDir is an array)
 */
export interface DocsSection {
  /** Filesystem path relative to siteDir (e.g., 'docs', 'api') */
  path: string;
  /** Docusaurus routeBasePath for this section (e.g., 'docs', 'api') */
  routeBasePath: string;
  /** Optional human-readable label shown as a section heading in llms.txt */
  label?: string;
}

/**
 * Markdown file paths assigned in one output directory. Shared by the standard
 * and custom passes so each doc gets one file and no doc overwrites another.
 */
export interface MarkdownPathRegistry {
  /** Lowercased output-relative paths already claimed. */
  usedPaths: Set<string>;
  /** Source doc path → output-relative path assigned to it. */
  docPaths: Map<string, string>;
  /** Source doc path → absolute URL of its generated markdown file. */
  markdownUrls?: Map<string, string>;
}

/**
 * Interface for processed document information
 */
export interface DocInfo {
  title: string;
  path: string;
  url: string;
  content: string;
  description: string;
  frontMatter?: Record<string, any>;
  /** Section label assigned when multiple docsDir sections are configured */
  section?: string;
  /**
   * Set by the processor: true when `url` is a Docusaurus route, false when it
   * was derived from the file path and frontmatter. Either way `url` already
   * reflects the frontmatter slug/id.
   */
  routeResolved?: boolean;
  /**
   * Set by the processor: true when the page's route carries no version prefix
   * (blog posts). Its markdown file belongs at the site root, and only the
   * version that owns the standard files lists it in `llms.txt`.
   */
  unversioned?: boolean;
  /** False when markdown generation failed and `url` is the page's HTML route. */
  markdownFile?: boolean;
}

/**
 * Interface for custom LLM file configuration
 */
export interface CustomLLMFile {
  /** Name of the output file (e.g., 'llms-python.txt') */
  filename: string;

  /** Glob patterns for files to include */
  includePatterns: string[];

  /** Whether to include full content (true) or links only (false) */
  fullContent: boolean;

  /** Custom title for this file (defaults to site title) */
  title?: string;

  /** Custom description for this file (defaults to site description) */
  description?: string;

  /** Additional patterns to exclude (combined with global ignoreFiles) */
  ignorePatterns?: string[];

  /** Order patterns for controlling file ordering (similar to includeOrder) */
  orderPatterns?: string[];

  /** Whether to include unmatched files last (default: true) */
  includeUnmatchedLast?: boolean;

  /** Version information for this LLM file */
  version?: string;

  /** Custom content to include at the root level (after title/description) */
  rootContent?: string;
}

/**
 * Configuration for a single documentation version.
 *
 * When `versions` is set, the plugin runs its full generation pipeline once per
 * version, writing each version's files under its own `path` subdirectory and
 * resolving links against that version's routes. Any field left unset falls back
 * to the corresponding top-level plugin option.
 */
export interface VersionConfig {
  /** Version identifier (e.g. 'nightly', 'stable', 'main', '0.0.1'). */
  name: string;
  /** Human-readable label for the `Version:` metadata line (defaults to `name`). */
  label?: string;
  /**
   * Source docs directory (or sections) for this version, relative to siteDir
   * (e.g. 'docs' for the current version, 'versioned_docs/version-1' for a
   * versioned one). Defaults to the top-level `docsDir`.
   */
  docsDir?: string | DocsSection[];
  /**
   * Output subdirectory and route prefix for this version (e.g. '' for the site
   * root, 'stable', '0.0.1'). Files are written to `<outDir>/<path>/` and links
   * resolve to routes under `/<path>/`. Defaults to `name`.
   */
  path?: string;
  /**
   * Route prefix this version's links must fall under, relative to the site's
   * baseUrl. Defaults to `path`. Set it to '' when the version's route segment
   * sits inside its sections' `routeBasePath` (Docusaurus serves a version at
   * `/<routeBasePath>/<versionPath>/`, e.g. `routeBasePath: 'docs/1.0'`).
   */
  routePrefix?: string;
  /** Per-version custom LLM files (defaults to the top-level `customLLMFiles`). */
  customLLMFiles?: CustomLLMFile[];
  /** Per-version include order (defaults to the top-level `includeOrder`). */
  includeOrder?: string[];
}

/**
 * Plugin options interface
 */
export interface PluginOptions {
  /** Whether to generate the llms.txt file (default: true) */
  generateLLMsTxt?: boolean;

  /** Whether to generate the llms-full.txt file (default: true) */
  generateLLMsFullTxt?: boolean;

  /** Base directory for documentation files (default: 'docs'), or an array of section objects */
  docsDir?: string | DocsSection[];

  /** Array of glob patterns for files to ignore */
  ignoreFiles?: string[];

  /** Custom title to use in generated files (defaults to site title) */
  title?: string;

  /** Custom description to use in generated files (defaults to site tagline) */
  description?: string;

  /** Custom file name for the links file (default: 'llms.txt') */
  llmsTxtFilename?: string;

  /** Custom file name for the full content file (default: 'llms-full.txt') */
  llmsFullTxtFilename?: string;

  /** Whether to include blog content (default: false) */
  includeBlog?: boolean;

  /** Filesystem path to the blog content directory, relative to siteDir (default: 'blog') */
  blogDir?: string;

  /** Docusaurus routeBasePath for the blog plugin (default: 'blog'). Set this to match `presets.blog.routeBasePath` if you've customized it (e.g. 'news'). */
  blogRouteBasePath?: string;

  /** Path transformation options for URL construction */
  pathTransformation?: {
    /** Path segments to ignore when constructing URLs (will be removed if found) */
    ignorePaths?: string[];
    /** Path segments to add when constructing URLs (will be prepended if not already present) */
    addPaths?: string[];
  };

  /** Array of glob patterns for controlling the order of files (files will be processed in the order of patterns) */
  includeOrder?: string[];

  /** Whether to include files that don't match any pattern in includeOrder at the end (default: true) */
  includeUnmatchedLast?: boolean;

  /** Array of custom LLM file configurations */
  customLLMFiles?: CustomLLMFile[];

  /** Global version for all generated LLM files */
  version?: string;

  /** Whether to exclude import statements from the generated content (default: false) */
  excludeImports?: boolean;

  /** Whether to remove redundant content that duplicates heading text (default: false) */
  removeDuplicateHeadings?: boolean;

  /**
   * PascalCase JSX component names to leave untouched in the generated
   * markdown instead of stripping their tags (default: []). Use this for
   * components whose props carry content the plugin cannot flatten, for
   * example `<PackageManagerTabs command="npm install x" />`. The
   * tags stay in the output; the site accepts the JSX or flattens the
   * components into plain markdown before this plugin runs.
   */
  preserveComponents?: string[];

  /** Whether to generate individual markdown files and link to them from llms.txt instead of original docs (default: false) */
  generateMarkdownFiles?: boolean;

  /** Array of frontmatter keys to preserve in generated individual markdown files (only used when generateMarkdownFiles is true) */
  keepFrontMatter?: string[];

  /** Custom content to include at the root level of llms.txt (after title/description, before TOC) */
  rootContent?: string;

  /** Custom content to include at the root level of llms-full.txt (after title/description, before content sections) */
  fullRootContent?: string;

  /** Whether to preserve directory structure in generated markdown files (default: true) */
  preserveDirectoryStructure?: boolean;

  /** Batch size for processing large document sets to prevent memory issues (default: 100) */
  processingBatchSize?: number;

  /** Whether to append .md to link URLs in llms.txt per the llmstxt.org spec (default: true) */
  addMdExtension?: boolean;

  /** Logging level for plugin output (default: 'normal'). Options: 'quiet', 'normal', 'verbose' */
  logLevel?: 'quiet' | 'normal' | 'verbose';

  /** Whether to warn about files that are ignored (no extension or unsupported extension) (default: false) */
  warnOnIgnoredFiles?: boolean;

  /** Whether to rewrite relative image URLs to absolute URLs in generated content (default: false).
   *  When enabled, references like `./img/foo.png` are resolved to their hashed build output URL
   *  (e.g., `https://site.com/assets/images/foo-abc123.png`) so LLMs can access the images. */
  rewriteImageUrls?: boolean;

  /** Whether to emit origin-relative URLs instead of absolute ones (default: false).
   *  Applies to index links and rewritten links between docs in generated
   *  content. Paths include the site's baseUrl, e.g. `/docs/page.md` instead of
   *  `https://site.com/docs/page.md`. Useful when the site can't pin a stable
   *  `url` (e.g. subpath deployments). */
  useRelativeUrls?: boolean;

  /**
   * Generate version-scoped LLM files. Provide an explicit array of versions, or
   * `'auto'` to detect them from Docusaurus docs versioning (versions.json +
   * versioned_docs/). Omit for the default single-root behavior.
   */
  versions?: VersionConfig[] | 'auto';

  /** Index signature for Docusaurus plugin compatibility */
  [key: string]: unknown;
}

/**
 * Plugin context with processed options
 */
/** How Docusaurus parses a Markdown file (the site's `markdown.format`). */
export type MarkdownFormat = 'md' | 'mdx' | 'detect';

export interface PluginContext {
  siteDir: string;
  outDir: string;
  siteUrl: string;
  docsDir: string;
  docTitle: string;
  docDescription: string;
  options: PluginOptions;
  routesPaths?: string[];
  /** Pre-built lookup map: image basename → hashed asset paths relative to outDir.
   *  Built once per postBuild run when rewriteImageUrls is true. */
  imageAssetMap?: Map<string, string[]>;
  docsSections: DocsSection[];
  /**
   * Output subdirectory (relative to outDir) for the version being generated.
   * Empty/undefined writes to the site root (the default).
   */
  outputSubdir?: string;
  /**
   * Route prefix (e.g. '/stable') the current version's URLs must fall under.
   * Empty/undefined means the root version.
   */
  routePrefix?: string;
  /**
   * Route prefixes owned by other versions. When resolving the root version's
   * URLs, routes under these prefixes are excluded so links stay at the root.
   */
  siblingPrefixes?: string[];
  /**
   * Match each doc only against routes under its own section's routeBasePath
   * (set when the routeBasePath comes from the Docusaurus docs config).
   */
  strictRouteScope?: boolean;
  /**
   * Localized content directories for the current locale: a source file under
   * `sourceDir` is read from the same relative path under `localizedDir` when
   * that file exists (Docusaurus i18n). Absolute paths.
   */
  localizedDirs?: Array<{ sourceDir: string; localizedDir: string }>;
  /** Markdown paths already assigned in this version's output directory. */
  markdownPaths?: MarkdownPathRegistry;
  /** The site's `markdown.format`; Docusaurus defaults to `'mdx'`. */
  markdownFormat?: MarkdownFormat;
}
