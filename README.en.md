# @tilo-ui/content-kit

[简体中文](./README.md) | English

> Content rendering and editing SDK for AI-agent frontends — SSE streaming Markdown, HTML ⇄ Markdown conversion, Word (`.docx`) review & redline comparison, Mermaid diagrams, resizable Tiptap tables, Yjs collaboration primitives, Chinese legal-document normalization, and a theme-token contract.

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![types](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](./tsconfig.json)
[![node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](./package.json)

**Live demo:** <https://tilo-ui.github.io/content-kit/>  
**Source mirrors:** [GitHub](https://github.com/tilo-ui/content-kit) · [CNB](https://cnb.cool/tilo-work/tilo-content-kit)  
**Version:** `0.7.0`  
**Docs:** [CHANGELOG](./CHANGELOG.en.md) · [Documentation Directory](./docs/README.en.md) · [Legal Module](./src/legal/README.en.md)

---

## What it is

Most AI products end up with the same problem: a model streams tokens into a frontend that was never designed to render a document. Chunks arrive mid-table, HTML arrives half-sanitized, Markdown and rich text coexist in the same database column, Word deliverables need tracked-change review and side-by-side comparison, and every product re-implements the same fixes.

`@tilo-ui/content-kit` is that layer, extracted and made reusable. It is a set of independent entry points — you import only the ones you need, and nothing else enters your bundle.

It was originally built for a legal-document production system, which is why it carries one domain-specific entry (`/legal`) alongside domain-agnostic ones. That entry is optional; skip it and the rest behaves like any content toolkit.

## Why it matters in the AI Agent era

- **Outputs have outgrown chat bubbles**: Agents increasingly produce deliverables — structured proposals, contracts, complex merged tables, Mermaid architecture diagrams, and Word redlines — where generic chat renderers break on mid-stream tables, Word HTML styling, and round-trip editing.
- **Full human-agent collaboration loop**: Covers SSE streaming (`StreamingMarkdown`), tracked-change review & dual-document comparison (`/docx` + review-tag anchor linking), rich collaborative editing with isolated undo (`/tiptap` + `/collab`), and HTML ⇄ Markdown round-trips (`/convert` + `/content`).
- **Battle-tested plumbing instead of fragile glue**: Unclosed-syntax streaming completion with flicker-free finalization, allow-list HTML/URL sanitization, injection-safe `--tk-*` theme-token contracts, and parity-checked table column widths — solved once and backed by automated tests.
- **Composable, zero-bundling, domain-agnostic**: Nine independent entry points with optional `peerDependencies`. Import only `/markdown` for streaming or only `/docx` for Word review without pulling in editors, collaboration libraries, or domain rules.

## Entry points

| Entry | Responsibility | Runtime deps |
| --- | --- | --- |
| `@tilo-ui/content-kit/content` | Shape detection (`isHtml` / `isMarkdown` / `isBlockContent` / `containsDisguisedMarkdown` / `isHtmlSubstantivelyEmpty`), allow-list HTML sanitization, A4 table column-width allocation, and streaming syntax scanning (`scanIncompleteMarkdown` / `completeIncompleteMarkdown`). Pure functions, no React, SSR-safe. | none |
| `@tilo-ui/content-kit/convert` | Two-way HTML ⇄ Markdown conversion (`htmlToMarkdown` handles `colspan` merged headers and excludes nested tables while preserving `<div align="center|right">` round-trips; `projectDocxHtmlToMarkdown` extracts complex tables and style alignments). | `marked`, `turndown` |
| `@tilo-ui/content-kit/markdown` | Unified renderer for static and incremental content (`MarkdownContent`, `StreamingMarkdown`), `DocxMarkdownProjection` rich-table projection, and review report tag presets (`REVIEW_CUSTOM_TAGS` / `createReviewTagComponents`). | peer |
| `@tilo-ui/content-kit/mermaid` | Independent Mermaid diagram renderer; `mermaid` is dynamically imported on the client only when this entry is used. | `mermaid` (optional peer) |
| `@tilo-ui/content-kit/docx` | Word (`.docx`) review preview (`DocxPreview`), revision panel (`RevisionPanel`), dual-document comparison (`DocxComparePreview`), client-side pagination (`paginateDocxDocument` / `rescalePaginatedPages`), and controlled `html` rendering with zero optional peer coupling. | `docxodus` (optional peer, host-supplied worker/wasm) |
| `@tilo-ui/content-kit/legal` | Chinese legal-document normalization: strip duplicated leading titles, bold standalone section headings, promote capitalized-number chapter lines, and run section integrity checks. Zero dependencies. | none |
| `@tilo-ui/content-kit/tiptap` | Out-of-the-box rich-text editor (`RichEditor`, `EditorToolbar` with collapsible tool groups and `hiddenToolbarItems` trimming, `TableBubbleMenu`, optional `VoiceInputButton`) plus a resizable table extension that persists `colwidth`. | peer |
| `@tilo-ui/content-kit/collab` | Yjs collaboration assembly with isolated undo managers and awareness; transport and auth are injected by the host. | peer |
| `@tilo-ui/content-kit/theme` | Theme-token contract: validated tokens in, `--tk-*` CSS variables out (`themeStyle()`). | none |
| `@tilo-ui/content-kit/styles.css` | Package styles. Everything consumes `--tk-*`, so the host can override without forking. | — |

`@tilo-ui/content-kit/editor` is a deprecated alias of `/tiptap` and will be removed in 1.0.

Heavy capabilities — React, Tiptap, ProseMirror, Yjs, `mermaid`, `docxodus` — are optional `peerDependencies`. The package does not bundle them, so one application ends up with a single instance of each. `mermaid` is only needed when importing `/mermaid`; `docxodus` assets (`workerUrl` and `wasmBasePath`) are provided by the host when importing `/docx`.

## Install

```bash
pnpm add @tilo-ui/content-kit@0.7.0
```

The package is published to a public registry (`https://npm.cnb.cool/tilo-work/tilo-npm-content-kit/-/packages/`) and needs no credentials. If that registry is unreachable from your network, build from source — see [Run locally](#run-locally).

## Quick start

```tsx
import * as content from '@tilo-ui/content-kit/content';
import { themeStyle } from '@tilo-ui/content-kit/theme';
import '@tilo-ui/content-kit/styles.css';

content.isMarkdown(text);               // true | false
content.isHtmlSubstantivelyEmpty(html); // guards against "<div></div>" payloads

const { style } = themeStyle(profile.tokens); // tokens -> --tk-* inline variables
```

### Streaming from an agent backend

The core use case: an SSE endpoint pushes tokens, and the frontend renders them as they arrive.

```tsx
import { useState, useEffect } from 'react';
import { StreamingMarkdown } from '@tilo-ui/content-kit/markdown';

function AgentReply({ body }: { body: ReadableStream<Uint8Array> }) {
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(true);

  useEffect(() => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    (async () => {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          setStreaming(false);
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        setText(buffer);
      }
    })();

    return () => reader.cancel();
  }, [body]);

  return <StreamingMarkdown content={text} hasNextChunk={streaming} />;
}
```

- `StreamingMarkdown` and `MarkdownContent` share the same remark pipeline and theme, so switching between static and streaming views never causes layout or behavior drift.
- `hasNextChunk` signals whether more chunks are expected: `true` auto-completes unclosed bold/code/table syntax and renders a cursor; `false` returns the static final state. `incompleteMarkdown="placeholder"` delegates unclosed fragments to skeleton components.
- `smooth` enables an adaptive typewriter drain queue (default `false`; accepts `true` or `{ drainMs, maxCharIntervalMs }`), accelerating on bursts and protecting UTF-16 surrogate pairs while skipping replay when mounted with `hasNextChunk={false}`.
- `urlTransform` forwards custom URL validation (pair with re-exported `defaultUrlTransform` to allow custom schemes such as `cite://` while keeping dangerous schemes blocked).
- Allow-listed custom tags use `customTags` + `customTagComponents` (e.g., `<think>`, `<risk-chip>`, `<change-chip>`, `<anchor-jump>`); non-allow-listed tags remain plain text. `disableDefaultStyles` disables default styles per category (`table`, `ul`, `ol`, `pre`, `blockquote`).
- Product-specific concerns — citation anchors and legal preprocessing — sit above the SDK, not inside it.

### Word (`.docx`) review, redline compare & pagination

`/docx` never imports `docxodus` at runtime or type level and keeps zero static coupling to optional Markdown peers (`react-markdown`, `remark-gfm`, `marked`, `turndown`). Hosts supply `workerUrl` and `wasmBasePath` for local rendering, or pass pre-rendered `html` for controlled mode without spawning a Worker.

```tsx
import { useRef } from 'react';
import { DocxPreview, DocxComparePreview, type DocxPreviewHandle } from '@tilo-ui/content-kit/docx';
import { DocxMarkdownProjection } from '@tilo-ui/content-kit/markdown';

const previewRef = useRef<DocxPreviewHandle>(null);

<DocxPreview
  ref={previewRef}
  data={docxBytes}
  workerUrl="/docxodus/docxodus.worker.js"
  wasmBasePath="/docxodus/wasm/"
  defaultPaginated={false}
  renderMarkdownView={(html) => <DocxMarkdownProjection html={html} />}
/>;

<DocxComparePreview
  originalData={v1Bytes}
  modifiedData={v2Bytes}
  workerUrl="/docxodus/docxodus.worker.js"
  wasmBasePath="/docxodus/wasm/"
  onExportCompareDocx={(bytes) => saveBytes(bytes)}
/>;
```

- **Revisions & comments**: `RevisionPanel` supports author filtering, batch selection, and optional `onResolveRevisions` callbacks; wide viewports (≥ 760px) render a sidebar with Comments/Revisions tabs, while narrow viewports switch to an expandable drawer. `scrollToAnchor` matches `data-source-anchor-id` and prefix-stripped `data-anchor`, falling back to text search.
- **Client-side pagination**: `pagination.ts` (`paginateDocxDocument` / `rescalePaginatedPages`) transforms hidden `#pagination-staging` sections into visible `.page-box` sheets supporting mixed portrait/landscape orientation, headers/footers, explicit page breaks, repeated table headers across pages, and responsive scaling. Pass `onPaginateDocument` to plug in a host-side engine such as `PaginationEngine`.
- **Dual-document compare**: `DocxComparePreview` calls `compareDocuments` once, caches `comparedBytes` for export and re-rendering, merges adjacent revisions via `mergeRevisionsToChanges` (skipping interleaved non-text revisions within the same anchor window), distinguishes format/structure-only revisions from empty diffs, and degrades to a stacked layout with a drawer below 760px.

### Editor toolbar and voice input

`RichEditor` from `/tiptap` ships with a complete `EditorToolbar`: tool groups (text styles, headings, alignment, lists/quotes) collapse into menu buttons by default for narrow screens (`collapsibleToolbar`, default `true`), and individual buttons can be trimmed with `hiddenToolbarItems` (`EditorToolbar` accepts `hiddenItems`). Pass `collapsibleToolbar={false}` to restore the flat layout.

Voice input is opt-in via `voiceInput?: VoiceInputConfig`: without it no voice DOM is rendered. The host injects a transport-agnostic `VoiceInputAdapter` (`start(handlers)`, `stop()`, `cancel()`), covering both streaming ASR (repeated `handlers.onInterim(text)`) and non-streaming ASR (a single `handlers.onFinal(text)` after `stop()`). The SDK renders the bottom-right microphone button, recording panel with timer, interim text, cancel/error states, optional `maxDurationSeconds` / `transformText`, and inserts the final transcript at the cursor position (or `insertAt: 'end'`).

```tsx
import { RichEditor, type VoiceInputAdapter } from '@tilo-ui/content-kit/tiptap';
import '@tilo-ui/content-kit/styles.css';

const voiceAdapter: VoiceInputAdapter = {
  start: (handlers) => connectYourAsr(handlers), // handlers.onInterim / onFinal / onError
  stop: () => stopYourAsr(),
  cancel: () => cancelYourAsr(),
};

<RichEditor
  value={markdown}
  onChange={setMarkdown}
  collapsibleToolbar
  hiddenToolbarItems={['strike', 'code']}
  voiceInput={{ adapter: voiceAdapter }}
/>;
```

### Mermaid diagrams

`/mermaid` is an independent sub-entry kept out of `/markdown`'s default module graph. Install `mermaid@11` as an optional peer and swap fenced `mermaid` code blocks in your `code` renderer:

```bash
pnpm add @tilo-ui/content-kit mermaid
```

```tsx
import { MarkdownContent, defaultMarkdownComponents } from '@tilo-ui/content-kit/markdown';
import { MermaidDiagram } from '@tilo-ui/content-kit/mermaid';

const components = {
  ...defaultMarkdownComponents,
  code: ({ className, children, ...props }) =>
    className?.includes('language-mermaid') ? (
      <MermaidDiagram
        code={String(children ?? '').replace(/\n$/, '')}
        hasNextChunk={streaming}
        theme="auto"
      />
    ) : (
      <code className={className} {...props}>{children}</code>
    ),
};

<MarkdownContent content={source} components={components} />;
```

`mermaid` is dynamically imported on the client only after a fenced block closes; SSR outputs source placeholders, and parse/render failures fall back to copyable source text.

## Run locally

Requires Node ≥ 22 and pnpm ≥ 10 (the repo pins `pnpm@10.27.0`).

```bash
git clone https://github.com/tilo-ui/content-kit.git
cd content-kit
pnpm install
pnpm build        # tsup, ESM + CJS + type declarations
pnpm test         # vitest, jsdom
pnpm typecheck    # tsc --noEmit
pnpm api:check    # verify public API snapshots have not drifted
```

To run the interactive demo site:

```bash
pnpm --filter @tilo-ui/content-kit-docs dev   # Vite dev server for demo/
```

Note that `pnpm dev` at the repository root is `tsup --watch` — it rebuilds the library, not the demo site.

The demo is a Vite + React app under `demo/`, declared as a workspace package (`@tilo-ui/content-kit-docs`). Its build output (`demo/dist`) is what GitHub Pages serves; the hosted demo above is generated from this repository.

### For reviewers

- The hosted demo (<https://tilo-ui.github.io/content-kit/>) is public and needs no login or credentials.
- Every panel on that site is interactive. The streaming section uses a locally synthesized SSE feed — no external model endpoint is called, so the demo works offline and without API keys.
- To evaluate from source, run `pnpm install && pnpm build && pnpm test`, then `pnpm --filter @tilo-ui/content-kit-docs dev`.
- The npm registry linked above is hosted outside GitHub. If it does not resolve from your region, use the source build instead; nothing in the evaluation depends on the registry.

## Repository layout

```
src/          package exports-driven entry points + src/internal (shared, not exported)
api/          machine-checked API snapshots, incl. compat-editor.api.md
              for the deprecated /editor alias
scripts/      build and API-report tooling (api-report.mjs, api-entry-contract.mjs)
tests/        vitest suites, incl. table-layout parity, docx review/compare/pagination, and API-entry contract
demo/         Vite + React interactive documentation site
docs/         human-readable documentation (no runnable code)
.kiro/        Kiro steering documents and one agent hook
```

## Verification

Three gates run on every change:

1. **Public API snapshots.** Each code entry in `package.json` `exports` has a snapshot generated from its emitted declarations, with content hashes stripped so rebuilds don't create false drift. `tsup.config.ts` and `pnpm api:check` use the same resolver, so an added public entry automatically becomes a build entry. `pnpm api:check` fails on API drift and on missing or stale snapshots, without writing files. Intentional changes require `pnpm api:update`, then a review of `git diff api/`; stale snapshots are reported for explicit removal after reviewing an entry removal.
2. **Table-layout parity.** The column-width allocator is pinned by a golden fixture (`tests/fixtures/table-layout.parity.json`) shared with the export path, so the on-screen table and the exported document allocate columns the same way.
3. **Test suites.** 47 vitest suites cover rendering, conversion, sanitization, legal normalization, Mermaid diagrams, Word review/compare/pagination, table behavior, theme tokens, voice input, and collaboration adapters. Tests never touch the network; external services are mocked.

## How Kiro was used

The repository keeps its working Kiro configuration under `/.kiro` as evidence.

**Steering documents** — three files in `.kiro/steering/` encode standing rules so the agent works inside the architecture instead of around it:

- `product.md` (`inclusion: always`) — the scope of each entry point and the zero-bundling principle.
- `tech-stack.md` (`Scope Globs: src/**, scripts/**, *.config.ts`) — build (tsup, ESM + CJS), test (vitest + jsdom), package manager (pnpm), and the rule that heavy capabilities stay optional peer dependencies.
- `conventions.md` (`inclusion: fileMatch` on `src/**` and `tests/**`) — public API must be declared in `package.json` `exports` and mirrored in `api/<entry>.api.md`; comments and commit messages follow Conventional Commits.

**Agent hook** — one `PostFileSave` hook (`.kiro/hooks/content-kit-hooks.json`) fires on `.ts` / `.tsx` edits and drives the verification loop: run `pnpm api:check`, update snapshots when the change is intentional, then run `pnpm typecheck` and `pnpm test` before considering the change done. API drift becomes a caught-at-save problem instead of a release-time one.

**Scope of this claim.** The above is the complete Kiro configuration in this repository. No custom agents, no MCP server, and no property-based testing are present, and none are claimed.

## Pre-existing code disclosure

This repository is new (created 12 November 2026; initial 40 commits fell between 12 and 18 November 2026), but not all of its source originated here.

The core rendering, Markdown/HTML conversion, HTML sanitization and Chinese legal-document normalization logic under `src/` was carried over from the editor layer of an internal legal-work platform, where the same implementation was already present before that platform's own history — the earliest tracked version of that code dates to September 2026.

Created during the submission period: the multi-entry zero-bundling packaging layer and its `exports` contract; the `api/*.api.md` snapshot gate and `scripts/api-report.mjs`; the initial vitest suites; the `demo/` site; the theme-token contract; and the entire `/.kiro` configuration.

## Third-party dependencies

Only `marked` and `turndown` are runtime dependencies; all others are optional `peerDependencies` supplied by the host and never bundled. Each library is used under its own license.

| Library | Role | Entry / Purpose | Git Homepage |
| --- | --- | --- | --- |
| **marked** | Runtime | `/convert`: Markdown → HTML parsing | <https://github.com/markedjs/marked> |
| **turndown** | Runtime | `/convert`: HTML → Markdown conversion | <https://github.com/mixmark-io/turndown> |
| **React** (`react` / `react-dom`) | Optional peer | Component rendering foundation | <https://github.com/facebook/react> |
| **react-markdown** | Optional peer | `/markdown`: unified static & streaming renderer | <https://github.com/remarkjs/react-markdown> |
| **remark-gfm** | Optional peer | `/markdown`: GFM tables & extended syntax | <https://github.com/remarkjs/remark-gfm> |
| **Tiptap** (`@tiptap/*`) | Optional peer | `/tiptap` `/collab`: rich-text editor & collaboration extensions | <https://github.com/ueberdosis/tiptap> |
| **ProseMirror** (`prosemirror-model` / `state` / `tables`) | Optional peer | `/tiptap`: document model & resizable tables | [prosemirror](https://github.com/ProseMirror/prosemirror) · [prosemirror-tables](https://github.com/ProseMirror/prosemirror-tables) |
| **Yjs / y-websocket** | Optional peer | `/collab`: CRDT collaboration & awareness | [yjs](https://github.com/yjs/yjs) · [y-websocket](https://github.com/yjs/y-websocket) |
| **Mermaid** | Optional peer | `/mermaid`: dynamic on-demand diagram rendering | <https://github.com/mermaid-js/mermaid> |
| **Docxodus** | Optional peer (host-supplied Worker/WASM) | `/docx`: Word review & redline comparison | <https://github.com/JSv4/Docxodus> |

## Contributing

Issues and pull requests are welcome. Public API changes must ship with an updated `api/<entry>.api.md` and a zero-diff `pnpm api:check`. Keep PRs small and focused.

## License

[MIT](./LICENSE)
