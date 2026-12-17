# Issue #27: Double Slash in URLs Research

## Issue Summary
When `generateMarkdownFiles: true` and `baseUrl: '/'`, URLs in generated markdown files contain double slashes, for example `//docs/file.md` instead of `/docs/file.md`.

## Root Cause Analysis

### Primary Bug Location
**File**: `/Users/mojo/docusaurus-plugin-llms/src/generator.ts`  
**Line**: 327  
**Code**:
```typescript
const newUrl = `${siteUrl}/${urlPath}`;
```

### Problem
The `siteUrl` passed to `generateIndividualMarkdownFiles()` already ends with a `/` when `baseUrl: '/'`, causing double slashes when concatenated with `urlPath`.

### Construction of `siteUrl`
**File**: `/Users/mojo/docusaurus-plugin-llms/src/index.ts`  
**Lines**: 245-250  
**Code**:
```typescript
// Normalize baseUrl: remove trailing slash unless it's root '/'
let normalizedBaseUrl = siteConfig.baseUrl || '/';
if (normalizedBaseUrl !== '/' && normalizedBaseUrl.endsWith('/')) {
  normalizedBaseUrl = normalizedBaseUrl.slice(0, -1);
}
const siteUrl = siteConfig.url + normalizedBaseUrl;
```

**Issue with Logic**:
- When `baseUrl: '/'`, `normalizedBaseUrl` is preserved as `/` (line 247 condition prevents removal)
- Therefore `siteUrl = siteConfig.url + '/'` → ends with `/`
- When combined with `generateIndividualMarkdownFiles()` at line 327, it produces `siteUrl` + `/` + `urlPath`
- Result: double slash (for example, `http://example.com//docs/file.md`)

## All URL Construction Locations

### Location 1: generator.ts - generateIndividualMarkdownFiles() ⚠️ BUG
**File**: `/Users/mojo/docusaurus-plugin-llms/src/generator.ts`  
**Line**: 327  
**Code**:
```typescript
const newUrl = `${siteUrl}/${urlPath}`;
```
**Status**: BUGGY - Does not check if `siteUrl` ends with `/`

### Location 2: processor.ts - processMarkdownFile() (Try Block) ✓ SAFE
**File**: `/Users/mojo/docusaurus-plugin-llms/src/processor.ts`  
**Line**: 82  
**Code**:
```typescript
fullUrl = new URL(resolvedUrl, siteUrl).toString();
```
**Status**: SAFE - URL constructor handles relative resolution correctly

### Location 3: processor.ts - processMarkdownFile() (Fallback) ✓ SAFE
**File**: `/Users/mojo/docusaurus-plugin-llms/src/processor.ts`  
**Lines**: 86-88  
**Code**:
```typescript
const baseUrl = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
const urlPath = resolvedUrl.startsWith('/') ? resolvedUrl : `/${resolvedUrl}`;
fullUrl = baseUrl + urlPath;
```
**Status**: SAFE - Explicitly removes trailing slash from `siteUrl` before concatenation

### Location 4: processor.ts - processMarkdownFile() (Fallback 2) ✓ SAFE
**File**: `/Users/mojo/docusaurus-plugin-llms/src/processor.ts`  
**Lines**: 146-147  
**Code**:
```typescript
const baseUrl = new URL(siteUrl);
fullUrl = `${baseUrl.origin}/${pathPart}`;
```
**Status**: SAFE - Uses URL constructor's `.origin` property (without trailing slash)

### Location 5: processor.ts - processMarkdownFile() (Fallback 3) ✓ SAFE
**File**: `/Users/mojo/docusaurus-plugin-llms/src/processor.ts`  
**Lines**: 151-152  
**Code**:
```typescript
const baseUrl = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
fullUrl = `${baseUrl}/${pathPart}`;
```
**Status**: SAFE - Explicitly removes trailing slash before concatenation

### Location 6: utils.ts - applyPathTransformations() ✓ SAFE
**File**: `/Users/mojo/docusaurus-plugin-llms/src/utils.ts`  
**Line**: 705  
**Code**:
```typescript
transformedPath = `${addPath}/${transformedPath}`;
```
**Status**: SAFE - This is for path transformation, not URL construction with `siteUrl`

## The Fix Required

**In generator.ts, line 327**:

**Current Code**:
```typescript
const newUrl = `${siteUrl}/${urlPath}`;
```

**Fixed Code**:
```typescript
const newUrl = siteUrl.endsWith('/') ? `${siteUrl}${urlPath}` : `${siteUrl}/${urlPath}`;
```

Or alternatively (more defensive):
```typescript
const baseUrl = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
const newUrl = `${baseUrl}/${urlPath}`;
```

The second approach mirrors the pattern already used successfully in `processor.ts` (lines 86-88, 151-152).

## Design Pattern Inconsistency

The `processor.ts` file already handles this correctly in multiple places by:
1. Checking if `siteUrl` ends with `/`
2. Removing the trailing slash before concatenation
3. Adding back a single `/` separator

However, `generator.ts` does not follow this same defensive pattern.

## Impact Assessment

- **Affected Feature**: `generateMarkdownFiles: true` with `baseUrl: '/'`
- **Broken URLs**: All generated markdown files will have double slashes in their URLs
- **Severity**: High - Breaks link functionality in generated content
- **Scope**: Limited to the `generateIndividualMarkdownFiles()` function (single location)

## Recommendation

Implement the fix at generator.ts:327 using the same pattern established in processor.ts to ensure consistency across the codebase.
