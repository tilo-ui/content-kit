# Changelog

[简体中文](./CHANGELOG.md) | English

This file documents externally visible changes to `@tilo-ui/content-kit`. Structure follows Keep a Changelog and versioning follows SemVer.

Conventions:

- During `0.x`, backwards compatibility is not guaranteed, but breaking changes must go through an "add new entry + keep old alias" transition and declare their removal version here.
- Release gate: `scripts/publish-content-kit.sh` checks that a section for the current version exists in `CHANGELOG.md` and aborts if missing.
- Machine-readable public API snapshots live in `api/*.api.md` (verified by `pnpm api:check`).

## [0.7.2] - 2026-12-31

### Added & Fixed

- **`/docx` granular toolbar controls & decomposition:** added 8 optional `DocxPreviewProps` flags (`showToolbar`, `showReviewStats`, `showPageNavigation`, `showPaginationToggle`, `showViewModeToggle`, `showRevisionToggle`, `showCommentToggle`, `showSidePanelToggle`); extracted `DocxToolbar`, `DocxSidePanel`, `hooks`, and `useDocxRenderPipeline`; toolbar returns `null` when no controls/stats are visible.
- **`/docx` render state machine & pagination perf:** reset `loadedDataRef.current = null` immediately on document switch so A→B→A races and mid-load option toggles always re-fetch revisions/comments and stats; `pagination.ts` batches per-section measurement and reuses cloned nodes instead of cloning non-split blocks twice; restored `defaultPaginated = false` clean streaming default (explicit `defaultPaginated` keeps paginated startup).
- **`/docx` responsiveness & a11y:** aligned `DocxComparePreview` wide-layout breakpoint (no sidebar flash at width 0) and added keyboard accessibility (`role="button"`, `tabIndex`, `aria-pressed`, `Enter`/`Space`) to change cards.

## [0.7.1] - 2026-12-30

### Fixed

- **`/docx` comment marker click, nested replies, and document-switch reset:** added click handling and wide-mode native `title` stripping for `href`-less `a.comment-marker[id^="comment-ref-"]` nodes (with marker fallback in `highlightCommentInDoc`); updated `CommentPanel` to walk `parentAnchorId` chains to the root comment with cycle protection so nested replies are preserved; cleared previous HTML, revisions, comments, and pagination state immediately when switching documents in `DocxPreview`.

## [0.7.0] - 2026-12-30

### Added & Enhanced

- **`/convert` merged header & nested table fixes + projection helper:** fixed the `htmlToMarkdown` `table` rule flattening nested tables and dropping columns on `colspan` merged headers (now uses direct child traversal and preserves the `<div align="center|right">` round-trip contract); added same-direction-only merging for adjacent alignment blocks; added `projectDocxHtmlToMarkdown` to extract complex `DocxRichTable` structures and alignment blocks with safe SSR/error fallbacks.
- **`/markdown` Word projection component & review tag preset:** added `DocxMarkdownProjection` (renders merged cells, nested tables, and aligned blocks) along with `REVIEW_CUSTOM_TAGS` (`risk-chip` / `change-chip` / `anchor-jump`) and `createReviewTagComponents` (safe fallback for invalid attributes and no-op clicks without callbacks), plus `.tk-review-*` and `.tk-docx-rich-table*` styles.
- **`/docx` revision panel, anchor jumping, client-side pagination & controlled HTML mode:** enabled `stampAnchors: true`; added `pagination.ts` (`paginateDocxDocument` / `rescalePaginatedPages`) for real paper-sheet pagination (supports `docxodus` `#pagination-staging` dual-source HTML, mixed portrait/landscape sections, headers/footers, explicit page breaks, repeated table headers across pages, and responsive scaling) plus optional `onPaginateDocument` hook and `scrollToPage` handle; added `getSearchRoot` so searches target visible paginated nodes rather than hidden staging; added `RevisionPanel` (author filter, multi-select, optional resolve callbacks) with Comments/Revisions tabs across sidebar and narrow drawer; `scrollToAnchor` matches `data-source-anchor-id` and prefix-stripped `data-anchor` with text fallback; supports controlled `html` rendering (no Worker spawned when `data` is omitted) and `renderMarkdownView` slot while keeping `dist/docx.js` free of optional peer static coupling.
- **`/docx` dual-document comparison & low-level RPC helpers:** added `DocxComparePreview` (single `compareDocuments` call caching `comparedBytes` for export and re-rendering, `convertDocxToHtml` rendering, `mergeRevisionsToChanges` pairing across interleaved non-text revisions, non-text revision notice, `<760px` stacked/drawer fallback, and controlled `html` mode); added `compareDocxToBytes`, `compareDocxToHtml`, `getDocxSemanticChanges` (raw `leftBytes/rightBytes` IR protocol), and `getDocxDocumentMetadata`.

### Added

- **Independent optional sub-entry `/docx` (native Word revision & comment review preview):**
  - Exports `DocxPreview`, `invalidateDocxEngine`, and protocol constants/types with zero runtime or type imports of `docxodus`; hosts supply `workerUrl` and `wasmBasePath`, and `docxodus` (`>=17.0.0 <18`) is declared as an optional peer dependency.
  - Shows a lightweight review toolbar only when revisions or comments exist: tracked-change view explicitly enables `renderTrackedChanges` (`RevisionPresentation.Word`), and final view reuses the same Worker with it set to `false`; comment threads support `parentAnchorId` replies, wide viewports (≥ 760px) render a sidebar with native `title` stripped and bidirectional text sync, and narrow viewports switch to inline highlights plus an expandable drawer.
  - Copies input bytes and transfers the clone via Transferable (host cached `ArrayBuffer` is never detached); splits `html`/`body` base styles and tracks `body` height bidirectionally (skips writes when delta `<= 1px`); supports request race cancellation, init/timeout retry, safe external link opening (`noopener noreferrer`), and `#anchor` interception; all styles use the `.tk-docx-` prefix and consume `--tk-*` variables.

## [0.6.13] - 2026-12-22

### Enhanced

- **`/markdown` `urlTransform` passthrough & `defaultUrlTransform` re-export:** `MarkdownContent` and `StreamingMarkdown` accept optional `urlTransform` (forwarded to `react-markdown`) and re-export `defaultUrlTransform` and `UrlTransform` so hosts can allow custom schemes such as `cite://` while keeping dangerous schemes filtered.
- **`/markdown` adaptive smooth drain (`smooth`):** `useStreaming` adds `drainMs` / `maxCharIntervalMs` / `initialDisplayed` with UTF-16 surrogate-pair safety; `StreamingMarkdown` adds optional `smooth?: boolean | StreamingSmoothOptions` (default `false`), accelerating drain on bursts and skipping replay when mounted with `hasNextChunk={false}`.
- **Multi-page demo site:** split `demo/` from a single long page into hash-routed pages per entry point with left-hand navigation, prev/next links, and interactive examples for conversion, sanitization, legal normalization, collaboration, and theming; legacy hash anchors map automatically to the new routes.

## [0.6.12] - 2026-12-21

### Fixed

- **Portal mounting for collapsed toolbar menus (`/editor`):** `ToolbarMenuGroup` menus now mount via `createPortal` into `document.body`, preventing `position: fixed` offset bugs when an ancestor applies `transform`/`translate` (such as centered modals).

## [0.6.11] - 2026-12-21

### Enhanced

- **Collapsible toolbar menus by category (`/editor`):**
  - `EditorToolbar` adds `collapsible` (default `true`): text styles, headings (H1–H3), alignment, and lists/quotes collapse into single menu buttons, significantly narrowing the toolbar width.
  - Menu items remain in the toolbar DOM (`hidden` when closed) to preserve `data-testid` selectors; menu panels use `fixed` positioning to avoid overflow clipping, close on action/outside click/Esc/scroll, and sync trigger icons/active highlights. Pass `collapsible={false}` (or `collapsibleToolbar={false}` on `RichEditor`) to restore flat buttons.
- **Per-item toolbar trimming (`/editor`):**
  - `EditorToolbar` adds `hiddenItems` (`EditorToolbarItem[]`: `bold`, `italic`, `strike`, `code`, `color-text`, `color-highlight`, `h1`–`h3`, `align-left`, `align-center`, `align-right`, `bullet`, `ordered`, `blockquote`, `table`, `hr`, `undo`, `redo`).
  - Works in both collapsed and flat modes; hides empty groups and removes redundant dividers automatically. `RichEditor` forwards `hiddenToolbarItems`.
- **Opt-in editor voice input button with unified streaming / non-streaming contract (`/editor` + `/tiptap`):**
  - `RichEditor` adds optional `voiceInput?: VoiceInputConfig` (no voice DOM rendered when omitted); both entries export `VoiceInputButton` and related types.
  - Host injects `VoiceInputAdapter` (`start(handlers)` / `stop()` / `cancel()`), supporting streaming ASR (multiple `onInterim`) and non-streaming ASR (single `onFinal` after `stop()`).
  - Displays a live popover with interim text and timer, cancel/error states, `maxDurationSeconds`, `transformText`, and single-transaction multi-line insertion at the cursor (or `insertAt: 'end'`).

## [0.6.10] - 2026-12-18

### Fixed & Enhanced

- **Automatic legal document title promotion & centered bold section headings (`/legal` + `/convert`):**
  - Aligned `LEGAL_SECTION_HEADING_LABELS` with the backend (`tilo_export.docx_parse_helpers`), covering defense/counterclaim/arbitration/appeal/retrial/enforcement/preservation/reconsideration requests, facts & reasons, defense reasons, court holdings, ascertained facts, and tribunal opinions; exported `isLegalSectionSubheading`.
  - Integrated `promoteLegalHeadingsInHtml` into `ensureHtml` to promote the leading legal title paragraph to `<h1>` when no `<h1>` exists, and center/bold top-level legal section headings outside tables and lists.

## [0.6.9] - 2026-12-17

### Fixed

- **Single-newline multi-line prose in `ensureHtml` (`/convert` + `/content`):** inserts blank lines between paragraphs for non-HTML text with 4+ single-newline lines while keeping lists, tables, blockquotes, and code fences compact; 2–3 line short blocks retain `<br>` soft line breaks.

## [0.6.8] - 2026-12-01

### Fixed

- **Multi-line inline markers inside streaming blockquotes (`/content` + `/markdown`):** `scanPairedMarker` strips CommonMark `>` prefixes by quote depth, allowing bold/italic/strikethrough pairing across consecutive same-depth lines while resetting on empty quote lines, depth changes, block starts, and horizontal rules.
- **LIFO closure for nested unclosed markers and 3-level nesting idempotency (`/content`):** preserves append-only nested ranges and closes them in LIFO order; `resolveNestedMarkerCollisions` escapes only the inner opening marker of the same kind, fixing URL leaks and non-idempotent re-completion.
- **Indented code blocks vs. list continuations (`/content`):** `markIndentedLines` tracks document start, blank lines, code fences, and list indentation stacks to avoid misclassifying list continuation lines as indented code blocks.

## [0.6.7] - 2026-11-30

### Added

- **Independent Mermaid sub-entry (`/mermaid`):**
  - Added `MermaidDiagram` (closed Mermaid source → SVG) without affecting `/markdown`'s default code block renderer.
  - Declared `mermaid` as an optional peer, dynamically imported on the client only after `hasNextChunk === false`.
  - Added streaming source placeholders, serialized rendering queue with stale-result discard, temporary DOM cleanup, copyable source fallbacks on parse/render/timeout/missing-dep errors, `onError`/`errorFallback`, and `theme="auto"` derived from `--tk-*` CSS variables.

### Fixed

- **Table column widths preventing single-character wrapping (`/content`):** added content-aware `READABLE_MIN_COL_WIDTH_PX` (88px) and `READABLE_PROSE_CELL_UNITS` (8 units) for browser rendering without altering backend export parity; proportional compression preserves hierarchy between long prose and short label columns.
- **Streaming Markdown races & false positives:** truncated unclosed links to the current line, ignored `|---` inside code blocks, prevented cross-block bold pairing, escaped dangling `*` for idempotency, and stopped `useStreaming` appends from resetting the timer.
- **Custom tag attribute sanitization:** strips `style`, `srcdoc`, `srcset`, and `javascript:`/`vbscript:`/`data:` URLs.
- **Table cell `<br>` fallback:** split a non-global regex for `.test()` to eliminate `lastIndex` state leakage.
- **Table blank-line preprocessing:** replaced nested quantifiers with line-by-line scanning to avoid regex backtracking.

### Changed

- **Promoted version number:** `0.6.7` formalizes the Mermaid capability previously overwritten onto `0.6.6` on 2026-11-30.
- SVG/PNG export is out of scope for `/mermaid`; `debounceMs` defaults to `0`.
- Added Mermaid interactive card to the demo site.

## [0.6.6] - 2026-11-30

### Added

- **Streaming Markdown fault tolerance (`/markdown` + `/content`):** added `hasNextChunk`, `tail`, `enableAnimation`, `incompleteMarkdown: 'off' | 'complete' | 'placeholder'`, `incompleteMarkdownComponentMap`, and zero-React `scanIncompleteMarkdown` / `completeIncompleteMarkdown` exports.
- **Custom tags (`/markdown`):** added allow-listed `customTags` + `customTagComponents` rendered via remark AST (`div[data-tk-tag]` for blocks, `span[data-tk-tag]` inline) without `rehype-raw`.
- **Render controls & observation:** added `componentsProps`, `paragraphTag`, `openLinksInNewTab`, `useMarkdownStream()`, `useStreaming()`, `disableDefaultStyles`, and `debug.onMetrics`.
- **Layered stylesheets:** split `index.css` and `editor.css`, concatenated in order into `dist/styles.css`.

### Changed

- Deprecated `isStreaming` in favor of `hasNextChunk`.
- Changed unclosed link/image fallback from escaping brackets to keeping label text only.

## [0.6.5] - 2026-11-29

### Fixed

- **Hardened `injectTableWidthsToHtml` against untrusted HTML (`content/table-html-inject`):** depth-aware scanning protects nested tables; hard caps enforce `colspan/rowspan <= 1000`, logical columns `<= 200`, rows `<= 2000`; `rowspan="0"` expands to section end; attribute boundary matching ignores `data-colspan` / `aria-colspan`.
- **DOM column index clamping (`tiptap/table/colwidth`):** clamps spans to 1–1000 and caps column indexing at 200, isolating nested tables.
- Added `tests/table-layout-boundary.spec.ts` (11 regression cases).

## [0.6.4] - 2026-11-21

### Added & Optimized

- **Table context menu & `RichEditor` enhancements:** added `TableBubbleMenu` with inline SVG icons, `showTableBubbleMenu`, `heightMode: 'full' | 'auto' | 'fixed'`, `minHeight`, `style` passthrough, `isDragging`, `renderHiddenTextarea`, and DOM `value` descriptor bridge; exported from both `/editor` and `/tiptap`.

### Fixed

- **Read-only interaction, footer stats, fixed height, CSS specificity, DOM value setter & focus:** removed `pointer-events: none` / `opacity` from disabled state so text remains selectable; added `tipsText` and pure-text character count gated by `showFooter`; applied inline `height`/`overflowY` for fixed height; wrapped default typography rules in `:where(.tk-content, .tk-editor-content)` for `(0,0,1)` specificity; silenced initial mount update and unified single-dispatch Markdown setter; added blank-area click focus and fixed placeholder selector.
- **Legal normalization idempotency & table protection (`normalizeLegalMarkdown`):** restricted compact list delimiter whitespace to `[ \t]*`, extracted `legal/align-containers.ts` with nesting tracking, skipped `<td>`/`<th>` internals, and preserved malformed containers.

## [0.6.3] - 2026-11-14

### Added & Optimized

- Released `EditorToolbar`, `RichEditor`, and `ColorPicker` exports with refined 32px button / 44px toolbar sizing and Tiptap `^3.34.0` compatibility.
- Added source fingerprinting (`content-kit-fingerprint.mjs`) and `--skip-unchanged-contract`.

## [0.6.2] - 2026-11-14

### Added

- Added zero-dependency inline-SVG `EditorToolbar` with text color/highlight `ColorPicker`, horizontal scroll (`multiline=false`) with sticky `extraActions` and group wrapping (`multiline=true`), plus controlled `RichEditor` with update mutex and `--tk-*` theme tokens.

## [0.6.1] - 2026-11-13

### Fixed

- **Table column handle tap capture (`tiptap/table/handle-click.ts`):** moved target resolution to `onMouseDown`, checking movement/duration on `onMouseUp` (<5px, <400ms) and cleaning up listeners in `destroy()`.
- **CSS token contract (`styles.css`):** hoisted defaults to `:root, :host`; wired `font-family-body`, `font-family-heading`, `page-padding-x`, `page-padding-y`, `table-border`, and `surface-low`; added dead-key test gate in `tests/theme.spec.ts`.
- **Self-contained golden fixture:** moved `document_style_profile.golden.json` into `tests/assets/` to eliminate sibling-repo dependency.

## [0.6.0] - 2026-11-11

### Added

- Added `/tiptap` entry (renamed from `/editor`, which remains as a deprecated alias until `1.0`).
- Added `/convert`, `/legal`, and `/theme` entries.
- Added table-layout cross-language parity fixture (`tests/fixtures/table-layout.parity.json`).
- Added `CollabAwarenessAdapter` and `tiloAwarenessAdapter` for injectable collaboration semantics.
- Added `scripts/api-report.mjs` and `api/*.api.md` snapshot gate (`pnpm api:check`).
- Added `src/internal/` shared layer, migrated regression tests (54 → 115), added `./package.json` export, and aligned table-column layout algorithm with backend SSOT (≤ 1px drift across all 6 parity cases).
- Completed CSS styling migration (Scheme B): removed Tailwind utility output from `components.tsx`.

### Changed

- Kept `/content` re-exporting deprecated `/convert` and `/legal` symbols during `0.6.0` for smooth migration.
- Split `ResizableTable` into `tiptap/ResizableTable.ts`, `tiptap/table/colwidth.ts`, and `tiptap/table/handle-click.ts`.
- Enabled tsup code `splitting`.
- Renamed CNB npm registry repo from `tilo-content-kit` to `tilo-npm-content-kit` (all historical versions preserved).

### Fixed

- Removed invalid `prose-p:text-[var(--text-base)]` utility, host-specific selectors, and unconditional `width: 100% !important`.
- Made publish script idempotent with registry path-scoped token keys, `npm whoami` preflight, and no `.npmrc` mutation.

### Removed

- Unused runtime dependencies (`clsx`, `tailwind-merge`) and unused peer dependencies (including `tailwindcss` and `@tailwindcss/typography`).

## [0.5.0] - 2026-11-11

### Added

- Extracted Yjs collaboration foundation into `/collab` (`useIsolatedUndoManagers`, `useUndoManagerStatus`, `patchYjsOriginSync`, `useBlockLocks`, `useCollabMembers`, `computeMembers`).

## [0.4.0] - 2026-11-11

### Added

- Extracted persistent-width Tiptap table extension into `/editor` (`ResizableTable`, `ResizableTableCell`, `ResizableTableHeader`, `resolveHandleTarget`, `TABLE_COLUMN_CLICK_EVENT`, `USER_TABLE_RESIZE_ORIGIN`).

## [0.3.1] - 2026-11-11

### Changed

- Connected private registry publish pipeline with credential detection and reachability preflight.

## [0.3.0] and earlier

Earlier versions were not archived in this repository. Known scope: `0.1.0`–`0.3.0` extracted the entry skeletons, content conversion/sanitization/table-layout helpers, and the Markdown renderer components.
