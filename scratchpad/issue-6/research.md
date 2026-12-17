# Issue #6 Research: Named Sections Support for llms.txt Generation

## Named sections in llms.txt generation

This research explores adding a new `sections` configuration option to the docusaurus-plugin-llms plugin to support named sections in llms.txt generation, inspired by the mkdocs-llmstxt functionality. Currently, the plugin uses `includeOrder` patterns to control file ordering, but the output displays all files under a flat "Table of Contents" heading without section groupings.

## Current Implementation Analysis

### 1. Type Definitions (src/types.ts)

**PluginOptions interface** (lines 55-135):
- Currently includes `includeOrder` (string[], line 92): Array of glob patterns controlling file processing order
- `includeUnmatchedLast` (boolean, default true, line 95): Whether to include unmatched files at the end
- No sections-related configuration exists

**CustomLLMFile interface** (lines 20-50):
- Has `orderPatterns` (string[], line 40): Allows ordering within custom files
- Has `includeUnmatchedLast` (boolean, line 43): Same behavior as parent options
- No sections support within custom files either

### 2. File Generation (src/generator.ts)

**generateLLMFile function** (lines 57-177):
- Takes array of `DocInfo[]` documents
- If `includeFullContent` is false (links-only mode):
  - Maps docs to TOC items with title and URL (lines 152-157)
  - Creates a single "## Table of Contents" section (line 165)
  - Renders all items as a flat list (line 165)
- If `includeFullContent` is true (full content mode):
  - Processes docs in batches and creates H2 sections per document (lines 91-132)
  - Uses `ensureUniqueIdentifier` for duplicate titles within sections (line 102)
  - Joins sections with horizontal rules (line 141)

**Key observation**: The function receives pre-ordered `DocInfo[]` but doesn't know about section grouping. The ordering happens upstream in `processFilesWithPatterns`.

### 3. File Processing (src/processor.ts)

**processFilesWithPatterns function** (lines 390-485):
- Takes `orderPatterns` array
- Applies filters first (include, ignore patterns)
- Then orders files by matching patterns in order (lines 427-436)
- Tracks matched files to avoid duplicates (line 424)
- Adds unmatched files at the end if `includeUnmatched` is true (lines 439-442)
- Returns flat `DocInfo[]` array

**Key observation**: All ordering logic is pattern-based and produces a single flat output. No grouping metadata is preserved or passed downstream.

### 4. Plugin Index (src/index.ts)

**Plugin entry point**:
- Validates options using `validatePluginOptions` (line 206)
- Calls `generateStandardLLMFiles` for standard output (line 314)
- Calls `generateCustomLLMFiles` for custom files (line 317)

**Validation** (lines 22-191):
- Validates `includeOrder` as array of strings (lines 23-31)
- Validates `customLLMFiles` with detailed per-item validation (lines 125-190)
- Would need to add sections validation here

## Proposed Type Definition for Sections

### Option 1: Section as Map (Recommended)

```typescript
export interface PluginOptions {
  // ... existing options ...

  /** Named sections configuration for organizing files in llms.txt
   * Maps section titles to patterns that match files in that section.
   * When defined, output structure becomes organized sections instead of flat list.
   * Mutually exclusive with includeOrder (sections takes precedence).
   */
  sections?: Record<string, string[]>;

  // Keep includeOrder for backward compatibility, but document precedence
  includeOrder?: string[];
}
```

**Advantages**:
- Simple, intuitive configuration matching the desired output
- Direct mapping of section names to file patterns
- Easy to reason about desired structure in config
- Handles section name directly without extra nesting

**Example config**:
```js
sections: {
  'Getting Started': [
    'getting-started/installation.md',
    'getting-started/quick-start.md',
  ],
  'API Reference': [
    'api/core/**/*.md',
    'api/plugins/**/*.md',
  ],
  'Advanced Topics': [
    'advanced/**/*.md',
  ],
}
```

### Option 2: Section as Array of Objects

```typescript
export interface Section {
  title: string;
  patterns: string[];
}

export interface PluginOptions {
  sections?: Section[];
}
```

**Advantages**:
- More structured, explicit schema
- Easier to extend with additional per-section options in the future
- More verbose but potentially clearer

**Disadvantages**:
- More verbose configuration
- Less intuitive than the map approach

## Impact on Core Functions

### 1. processFilesWithPatterns (processor.ts)

**Current signature**:
```typescript
export async function processFilesWithPatterns(
  context: PluginContext,
  allFiles: string[],
  includePatterns: string[] = [],
  ignorePatterns: string[] = [],
  orderPatterns: string[] = [],
  includeUnmatched: boolean = false
): Promise<DocInfo[]>
```

**Need**: Return data structure preserving section grouping information.

**Options**:
- **Option A**: Extend `DocInfo` with optional `section?: string` field
  - Minimal impact on existing code
  - Sections flow through as metadata on each document
  - Generator can then group by section for output
  
- **Option B**: Return new type `SectionedDocInfo[]`:
  ```typescript
  export interface SectionedDocInfo {
    sectionTitle?: string;
    documents: DocInfo[];
  }
  ```
  - Cleaner grouping logic
  - Requires more changes downstream
  - More explicit about structure

**Recommendation**: Option A (extend DocInfo) requires fewer changes and maintains backward compatibility.

### 2. generateLLMFile (generator.ts)

**Current behavior**: Takes flat `DocInfo[]` and renders as single TOC or batched full content.

**Required changes**:
- Check if docs contain `section` metadata
- If sections present, render as **named H2 sections** (links-only mode):
  ```markdown
  ## Getting Started
  - [Installation](url)
  - [Quick Start](url)

  ## API Reference
  - [Core API](url)
  - [Plugin API](url)
  ```
- If no sections, preserve current behavior (backward compatible)
- For full content mode: Section becomes H1, documents become H2 (nested hierarchy)

**Implementation location**: Around line 151-167 for links-only rendering.

### 3. generateStandardLLMFiles (generator.ts)

**Current flow** (line 346-437):
1. Calls `processFilesWithPatterns` with `includeOrder` patterns
2. Optionally generates markdown files
3. Calls `generateLLMFile` twice (links and full content)

**Required changes**:
- Before calling `processFilesWithPatterns`, check if `sections` is defined
- If sections defined:
  - Process each section's patterns separately, preserving section context
  - Merge results with section metadata attached to each DocInfo
- Pass modified docs to `generateLLMFile`

### 4. Validation (index.ts)

**Add validation block** (after line 123, before customLLMFiles validation):
```typescript
// Validate sections
if (options.sections !== undefined) {
  if (typeof options.sections !== 'object' || Array.isArray(options.sections)) {
    throw new Error('sections must be an object mapping section names to pattern arrays');
  }

  for (const [sectionName, patterns] of Object.entries(options.sections)) {
    if (!isNonEmptyString(sectionName)) {
      throw new Error('sections keys (section names) must be non-empty strings');
    }
    if (!Array.isArray(patterns)) {
      throw new Error(`sections.${sectionName} must be an array of patterns`);
    }
    if (!patterns.every(item => typeof item === 'string')) {
      throw new Error(`sections.${sectionName} must contain only strings`);
    }
  }

  // sections and includeOrder are mutually exclusive
  if (options.includeOrder && options.includeOrder.length > 0) {
    logger.warn('Both sections and includeOrder are defined. sections will take precedence, includeOrder will be ignored.');
  }
}
```

## Interaction with Existing Features

### includeOrder Compatibility

**Current behavior**: Flat ordering of files via pattern matching.

**With sections**: Two paths:
1. If `sections` defined: Use section-based ordering (precedence), `includeOrder` ignored with warning
2. If `sections` not defined: Current `includeOrder` behavior unchanged (backward compatible)

**Recommendation**: Sections take precedence if both defined. Document this.

### includeUnmatchedLast Interaction

**Current behavior**: Files not matching any `includeOrder` pattern are appended at end.

**With sections**: Only applies if sections don't cover all files:
- Files matching any section pattern are grouped into sections
- Files not matching any section pattern are appended at end (if `includeUnmatchedLast` true)
- Could optionally create "Other" section for unmatched files

### ignoreFiles Interaction

**No change needed**: Global `ignoreFiles` patterns should still apply before sections processing.

**Implementation order**:
1. Apply global `ignoreFiles` patterns
2. If sections defined, apply section patterns to remaining files
3. If `includeUnmatchedLast` true, append remaining files

### customLLMFiles Interaction

**Option 1**: Extend CustomLLMFile interface with sections:
```typescript
export interface CustomLLMFile {
  // ... existing ...
  sections?: Record<string, string[]>;  // Same structure as PluginOptions
}
```
- Allows different custom files to have different section structures
- Reuses all validation logic

**Option 2**: Keep customLLMFiles simple
- Custom files use `orderPatterns` only (current behavior)
- Only standard llms.txt/llms-full.txt support sections

**Recommendation**: Option 1 (extend CustomLLMFile) provides consistency and flexibility.

### Custom Root Content

**No change needed**: `rootContent` and `fullRootContent` appear before sections in output:
```markdown
# Title

Description

Version: X.Y.Z

[Custom root content here]

## Section 1
- item
- item

## Section 2
- item
```

## Output Format Examples

### Links-only mode with sections (llms.txt)

```markdown
# My Documentation

> Complete reference documentation

This file contains links to documentation sections following the llmstxt.org standard.

## Getting Started
- [Installation](https://example.com/getting-started/install)
- [Quick Start](https://example.com/getting-started/quick-start)
- [Configuration](https://example.com/getting-started/config)

## API Reference
- [Core API](https://example.com/api/core)
- [Plugin System](https://example.com/api/plugins)

## Advanced Topics
- [Performance Tuning](https://example.com/advanced/perf)
- [Custom Extensions](https://example.com/advanced/extensions)
```

### Full content mode with sections (llms-full.txt)

```markdown
# My Documentation

> Complete reference documentation

This file contains all documentation content in a single document following the llmstxt.org standard.

# Getting Started

## Installation

Content from getting-started/installation.md...

## Quick Start

Content from getting-started/quick-start.md...

---

# API Reference

## Core API

Content from api/core.md...

## Plugin System

Content from api/plugins.md...

---

# Advanced Topics

## Performance Tuning

Content from advanced/perf.md...
```

## Implementation Plan

### Phase 1: Type Definitions and Validation
1. Add `sections?: Record<string, string[]>` to `PluginOptions` interface
2. Add optional `sections?: Record<string, string[]>` to `CustomLLMFile` interface
3. Add sections validation in `validatePluginOptions`
4. Add mutual exclusivity warning if both sections and includeOrder defined
5. Extend `DocInfo` with optional `section?: string` field

### Phase 2: Document Processing
1. Create new helper function `processDocumentsWithSections` in processor.ts
   - Takes sections config and all files
   - Processes each section's patterns separately
   - Attaches section name to each DocInfo
   - Handles unmatched files
   - Preserves order within sections
2. Update `generateStandardLLMFiles` to detect sections and call new helper
3. Similar changes for custom LLM files if extending CustomLLMFile

### Phase 3: Output Rendering
1. Update `generateLLMFile` to check for sections metadata
2. For links-only mode:
   - Group docs by section
   - Render each section as H2 with items as list
3. For full content mode:
   - Render each section as H1
   - Documents in section as H2
4. Preserve backward compatibility: no sections = current behavior

### Phase 4: Testing and Documentation
1. Add unit tests for section processing
2. Add integration tests for output rendering
3. Update README with examples
4. Add deprecation note to includeOrder if both used
5. Document interaction with other features

## Backward Compatibility

**Zero breaking changes**:
- `sections` is new optional parameter (defaults to undefined)
- When undefined, current behavior unchanged
- `includeOrder` continues to work when `sections` undefined
- Output format identical when no sections used

**Migration path for existing configs**:
Users with `includeOrder` can migrate to `sections` manually:
```js
// Before (includeOrder)
includeOrder: [
  'getting-started/*',
  'guides/*',
  'api/*',
]

// After (sections)
sections: {
  'Getting Started': ['getting-started/*'],
  'Guides': ['guides/*'],
  'API': ['api/*'],
}
```

## Edge Cases to Handle

1. **Empty section**: Pattern matches no files
   - Should section still render empty?
   - Recommendation: Skip empty sections silently

2. **File matches multiple sections**: 
   - Pattern overlap in section definitions
   - First section wins (maintain processing order)
   - Warning in verbose logging

3. **File matches section and includeOrder**:
   - `sections()` takes precedence
   - `includeOrder` ignored with warning
   - Recommendation: document this

4. **Unmatched files with sections defined**:
   - Include at end if `includeUnmatchedLast` true
   - Optional future: Create "Other" section

5. **Custom files with sections**:
   - Each custom file can have independent section structure
   - Different custom files can have different sections
   - No conflict with standard file sections

## Risk Assessment

### Low Risk
- Type definition additions (non-breaking)
- Validation logic (catches early)
- Output format (backward compatible)

### Medium Risk
- Processing logic changes (needs thorough testing)
- Interaction with existing patterns (test all combinations)
- Edge cases with overlapping patterns

### Mitigation
- Comprehensive test suite covering all combinations
- Clear documentation of behavior
- Gradual rollout with beta period
- Deprecation timeline for includeOrder (if desired later)

## Conclusion

Adding named sections support via a new `sections` option is feasible with minimal breaking changes. The implementation preserves full backward compatibility while providing the desired feature. The recommended approach uses a `Record<string, string[]>` type definition, processes sections during document collection, and attaches section metadata to each document for downstream rendering.

The feature naturally integrates with existing functionality (ignoreFiles, customLLMFiles, etc.) and requires changes primarily in three areas: type definitions, document processing, and output rendering.
