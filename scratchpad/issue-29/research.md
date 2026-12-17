# Issue #29 Research: preserveDirectoryStructure Option Not Properly Passed Through

## preserveDirectoryStructure option extraction and propagation

The `preserveDirectoryStructure` option is defined in the `PluginOptions` interface but is **not extracted from the options during plugin initialization** and **not included in the `pluginContext.options` object** that gets passed to the generator functions. This breaks the entire chain and causes the option to be undefined when needed.

## Issue Trace

### 1. Option Definition (✓ Correct)

**File**: `/Users/mojo/docusaurus-plugin-llms/src/types.ts` (line 122)

```typescript
/** Whether to preserve directory structure in generated markdown files (default: true) */
preserveDirectoryStructure?: boolean;
```

The option is properly defined in the `PluginOptions` interface.

### 2. Option Validation (✓ Correct)

**File**: `/Users/mojo/docusaurus-plugin-llms/src/index.ts` (lines 71-86)

```typescript
const booleanOptions = [
  'generateLLMsTxt',
  'generateLLMsFullTxt',
  'includeBlog',
  'includeUnmatchedLast',
  'excludeImports',
  'removeDuplicateHeadings',
  'generateMarkdownFiles',
  'preserveDirectoryStructure'
] as const;
```

The option is correctly validated as a boolean.

### 3. **BREAKING POINT #1**: Missing Extraction from Options

**File**: `/Users/mojo/docusaurus-plugin-llms/src/index.ts` (lines 208-229)

This is where the first bug occurs. The `preserveDirectoryStructure` option is **NOT destructured** from the `options` parameter:

```typescript
const {
  generateLLMsTxt = true,
  generateLLMsFullTxt = true,
  docsDir = 'docs',
  ignoreFiles = [],
  title,
  description,
  llmsTxtFilename = 'llms.txt',
  llmsFullTxtFilename = 'llms-full.txt',
  includeBlog = false,
  pathTransformation,
  includeOrder = [],
  includeUnmatchedLast = true,
  customLLMFiles = [],
  excludeImports = false,
  removeDuplicateHeadings = false,
  generateMarkdownFiles = false,
  keepFrontMatter = [],
  rootContent,
  fullRootContent,
  logLevel = 'normal',
  // Missing: preserveDirectoryStructure
  // Missing: processingBatchSize  
  // Missing: warnOnIgnoredFiles
} = options;
```

**Missing variables**:
- `preserveDirectoryStructure`
- `processingBatchSize` (also missing)
- `warnOnIgnoredFiles` (also missing)

### 4. **BREAKING POINT #2**: Not Included in pluginContext.options

**File**: `/Users/mojo/docusaurus-plugin-llms/src/index.ts` (lines 253-281)

The `pluginContext.options` object is created but missing the three options:

```typescript
const pluginContext: PluginContext = {
  siteDir,
  outDir,
  siteUrl,
  docsDir,
  docTitle: title || siteConfig.title,
  docDescription: description || siteConfig.tagline || '',
  options: {
    generateLLMsTxt,
    generateLLMsFullTxt,
    docsDir,
    ignoreFiles,
    title,
    description,
    llmsTxtFilename,
    llmsFullTxtFilename,
    includeBlog,
    pathTransformation,
    includeOrder,
    includeUnmatchedLast,
    customLLMFiles,
    excludeImports,
    removeDuplicateHeadings,
    generateMarkdownFiles,
    keepFrontMatter,
    rootContent,
    fullRootContent,
    // Missing: preserveDirectoryStructure
    // Missing: processingBatchSize
    // Missing: warnOnIgnoredFiles
  }
};
```

### 5. Where It's Used (Shows the Impact)

**File**: `/Users/mojo/docusaurus-plugin-llms/src/generator.ts` (lines 404 and 492)

In `generateStandardLLMFiles()`:
```typescript
context.options.preserveDirectoryStructure !== false // Default to true
```

In `generateCustomLLMFiles()`:
```typescript
context.options.preserveDirectoryStructure !== false // Default to true
```

Both attempt to access `context.options.preserveDirectoryStructure`, but it's always `undefined`, so the condition `undefined !== false` evaluates to `true`, masking the bug by falling back to the default behavior.

**File**: `/Users/mojo/docusaurus-plugin-llms/src/generator.ts` (line 369 and 453)

Both functions try to extract `processingBatchSize` from options with a default value, which works but the user-provided value is lost:
```typescript
processingBatchSize = 100
```

**File**: `/Users/mojo/docusaurus-plugin-llms/src/generator.ts` (line 527)

The `collectDocFiles()` function tries to use `warnOnIgnoredFiles` from options with a default:
```typescript
const { ignoreFiles = [], includeBlog = false, warnOnIgnoredFiles = false } = options;
```

This also falls back to the default, losing user configuration.

## Root Cause

The destructuring assignment in the main plugin function validates three plugin options but never extracts them, preventing them from being passed through the plugin context to the generator functions.

## The Fix Required

In `/Users/mojo/docusaurus-plugin-llms/src/index.ts`:

1. **Line 208-229**: Add three variables to the destructuring assignment:
   ```typescript
   preserveDirectoryStructure = true,
   processingBatchSize = 100,
   warnOnIgnoredFiles = false,
   ```

2. **Line 260-280**: Add the three options to the `pluginContext.options` object:
   ```typescript
   options: {
     // ... existing options ...
     preserveDirectoryStructure,
     processingBatchSize,
     warnOnIgnoredFiles,
   }
   ```

## Affected Options

- `preserveDirectoryStructure`: Defaults to true in fallback (line 404, 492), but user value is ignored
- `processingBatchSize`: Defaults to 100 in fallback (line 369, 453), but user value is ignored  
- `warnOnIgnoredFiles`: Defaults to false in fallback (line 527), but user value is ignored

All three options appear to work due to fallback defaults in the consuming functions, which masks the bug. The issue manifests as **user configuration being silently ignored** rather than an obvious crash.
