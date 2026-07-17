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
}

/**
 * Interface for custom LLM file configuration
 */
export interface CustomLLMFile {
  /** Name of the output file (e.g., 'llms-python.txt') */
  filename: string;
  
  /** Glob patterns for files to include */
  includePatterns: string[];
  
  /** Whether to include full content (true) or just links (false) */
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

  /** Whether to append .md to link URLs in llms.txt per the llmstxt.org spec (default: true).
   *  Only takes effect when `generateMarkdownFiles` is also enabled; otherwise link URLs are
   *  left unchanged so they don't point at .md files that were never generated. */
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
   *  When enabled, links in `llms.txt` use the path only — including the site's
   *  baseUrl — e.g. `/docs/page.md` instead of `https://site.com/docs/page.md`.
   *  Useful when the site can't pin a stable `url` (e.g. subpath deployments). */
  useRelativeUrls?: boolean;

  /** Index signature for Docusaurus plugin compatibility */
  [key: string]: unknown;
}

/**
 * Plugin context with processed options
 */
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
} 