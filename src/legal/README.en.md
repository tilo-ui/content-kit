# `src/legal` — Chinese Legal Document Domain Rules

[简体中文](./README.md) | English

This directory implements the `@tilo-ui/content-kit/legal` entry point. It handles Markdown parsing and integrity-check rules specific to **Chinese legal document writing conventions**.

- Pure, synchronous, SSR-safe functions: no DOM, network, or filesystem access.
- Depends only on internal modules in this directory and `isHtmlSubstantivelyEmpty` from `src/content/classify.ts`; zero third-party dependencies.
- Does not render HTML. See `/markdown` for Markdown rendering and `/convert` for HTML ⇄ Markdown conversion.

Why a separate entry point: rules such as capitalized-number chapter headings, claim sub-headings, and duplicated title stripping apply only to Chinese legal documents and evolve independently from generic content utilities. Placing them in `/content` would couple unrelated consumers to domain-specific rules.

## File responsibilities

| File | Responsibility |
| --- | --- |
| `index.ts` | Entry barrel: re-exports `CONTENT_KIT_VERSION` and all public symbols in this directory |
| `align-containers.ts` | Isolates HTML block alignment containers (center/right) with blank lines to prevent swallowing subsequent ordered lists (internal) |
| `document-title.ts` | Strips duplicated leading document titles; line-level predicates for capitalized-number chapters and level-3 sub-headings |
| `legal-section-headings.ts` | Bold normalization for standalone lines such as `诉讼请求：` and `事实与理由：` |
| `normalize.ts` | Main normalization pipeline for legal Markdown (orchestrates the helpers above) |
| `section-integrity.ts` | Structured section extraction and item-level truncation detection |

## Public exports

Import from the package entry:

```ts
import {
  CONTENT_KIT_VERSION,
  normalizeLegalMarkdown,
  stripLeadingDocumentTitle,
  isLegalChapterHeading,
  isLegalSubSectionHeading,
  boldLegalSectionHeadings,
  legalSectionHeadingHtml,
  extractLegalSections,
  checkSectionIntegrity,
  type LegalDocumentSections,
  type SectionIntegrityCheckResult,
  type IntegrityFailureReason,
} from '@tilo-ui/content-kit/legal';
```

These symbols are part of the public API; renaming or changing their semantics impacts downstream rendering and quality gates.

## API reference

### `normalizeLegalMarkdown(content: string): string`

Main normalization pipeline for Chinese legal Markdown. Returns `''` for empty input; otherwise applies these steps in order:

1. **Trim leading and trailing whitespace.**
2. **Heal escaped underscores:** restores consecutive `\_\_` back to `____` to fix blank fill-in lines previously over-escaped by turndown.
3. **Unwrap accidentally wrapped HTML shells:** when the entire payload is wrapped in `<p>` / `<div>` but is actually Markdown, strip the wrapper.
   - Containers with `align` attributes or `text-align` styles are preserved as layout assets (centered titles, right-aligned signatures) via placeholders and restored afterwards.
   - The unwrapped result is adopted only if it exhibits Markdown signals (headings, table rows, bold text, or Chinese numeral headings).
4. **Isolate alignment containers with blank lines:** delegates to `normalizeAlignContainers` to pad `<div>` / `<p>` alignment containers with internal and surrounding blank lines so inner headings do not degrade into plain text and CommonMark HTML blocks do not swallow trailing ordered lists.
   - Tracks nested same-tag depth (outermost first, recursive inside).
   - Leaves content inside `<td>` / `<th>` untouched to avoid breaking table structure.
   - Preserves unclosed/malformed containers as-is.
   - Idempotent on repeated calls.
5. **Split compact list items:** splits inline multi-item claims such as `1. 判令……； 2. 判令……` into separate lines so they compile as a standard ordered list. Consumes only horizontal whitespace (`[ \t]*`) after delimiters so re-running does not insert extra blank lines.
6. **Bold standalone section headings:** see `boldLegalSectionHeadings`.
7. **Prevent accidental Setext headings:** inserts a blank line between a text line and an immediately following `---` / `***` / `___` so it parses as a horizontal rule rather than an `<h2>`.
8. **Promote legal hierarchy headings:**
   - lines matching `isLegalChapterHeading` are promoted to `##`;
   - lines matching `isLegalSubSectionHeading` are promoted to `###`.
9. **Normalize spacing around bold markers:** `**诉讼请求: **` → `**诉讼请求:** ` and collapses redundant horizontal whitespace before bold tokens.
10. **Normalize compound heading prefixes:** `## # 附件` → `## 附件` (requires horizontal whitespace between hash groups so valid `##` / `###` headings are preserved).

Because step 8 checks that lines do not already start with `#`, repeated calls will not double-prefix headings.

### `stripLeadingDocumentTitle(content: string, documentTitle?: string): string`

Removes a **first-line** `<h1>` heading that duplicates the document metadata title during Markdown preprocessing.

- Supports both standard `# 标题` and `<div align="center">` wrapped `# 标题`.
- Normalizes both sides before comparison by stripping wrapping book-title marks, full/half-width spaces, and leading/trailing punctuation.
- Uses **strict equality**, never substring matching (e.g., title `民事起诉状` will not remove `民事起诉状副本`).
- Returns input unchanged when input is empty, title is empty/normalizes to empty, or the first line does not match.
- Matches only at the start of the content; leading blank lines prevent matching.

### `isLegalChapterHeading(line: string): boolean`

Checks whether a single line is a Chinese capitalized-number chapter heading (e.g., `一、原告基本情况`). Returns `true` only when all conditions hold:

- non-empty after trimming and does not start with `#`;
- length between 4 and 30 characters inclusive;
- matches `^([一二三四五六七八九十百]{1,3})、(.+)$`;
- body does not end with clause punctuation (`、，,；;：:。`);
- body does not start with consecutive ordinal/quantity words (e.g., `二月份`, `二两项`).

### `isLegalSubSectionHeading(line: string): boolean`

Checks whether a single line is a level-3 legal sub-heading (e.g., `（一）借款事实证据`). Returns `true` only when all conditions hold:

- non-empty after trimming and does not start with `#`;
- length between 4 and 30 characters inclusive;
- matches `^[（(]([一二三四五六七八九十百]{1,3})[）)](.+)$`;
- body does not end with `、，,；;：:。！？!?`;
- body does not contain `。；;` (treated as factual narrative rather than a heading).

The length and punctuation guards prevent factual sentences such as `（一）2025年1月25日……转账人民币3,000元。` from being promoted as headings.

### `boldLegalSectionHeadings(markdown: string): string`

Wraps standalone bare labels `诉讼请求：` and `事实与理由：` in bold markers.

- Matches only those two labels while preserving leading indentation, trailing horizontal spaces, and preceding newlines.
- Skips lines that already carry `#` heading markers or `**` bold markers.
- Returns `''` for empty input.

### `legalSectionHeadingHtml(text: string): string | null`

For rendering paths that bypass Markdown preprocessing (such as shared document previews): returns `<strong>诉讼请求：</strong>` (or equivalent fixed allow-listed label) when a single line matches a bare section heading, otherwise `null`. No user input is interpolated into the HTML tag.

### `extractLegalSections(content: string): LegalDocumentSections`

Extracts key legal-document sections via a state machine:

| Field | Meaning |
| --- | --- |
| `title` | Main document title (`起诉状`, `民事起诉状`, `答辩状`, `仲裁申请书`, `反诉状`) |
| `partiesText` | Party information between the title and claims section |
| `claims` | Claim / arbitration-request items |
| `factsParagraphs` | Non-empty lines under the facts & reasons section |
| `closing` | `此致` and court / arbitration-commission lines |
| `signatures` | Signatory (`具状人` / `起诉人` / `申请人` / `原告`) and date lines |
| `substantiveTextLength` | Character count after removing HTML tags, whitespace, and zero-width characters |

When no title is detected, lines preceding the claims section are placed in `partiesText`.

Section detection rules:

- Claims: `诉讼请求` / `仲裁请求` (with optional `#`, bold markers, colons, or `<div>` wrappers).
- Facts & reasons: `事实与理由` / `事实和理由` / `事实及理由`.
- Closing: lines starting with `此致`, or ending with `人民法院` / `仲裁委员会` while in facts/closing state.
- Signatures: only recognized after closing (`具状人` / `起诉人` / `申请人` / `原告`, or `YYYY年M月D日` dates).

Claim items are split by numbering (`1.`, `1、`, `（1）`, `(1)`) and retained if numbered or containing verbs such as `判令` / `支付` / `赔偿` / `归还` / `返还` / `承担`.

`cleanText` converts `<br>` and block closing tags (including Yjs / ProseMirror `</paragraph>`, `</heading>`, `</listItem>`, etc.) to newlines before stripping remaining tags.

### `checkSectionIntegrity(baselineContent, targetContent): SectionIntegrityCheckResult`

Compares a controlled baseline against target content to detect substantive truncation. Evaluated in order (returns on first hit):

1. **Empty baseline** (`undefined` or substantively empty HTML) → `isTruncated: false`, `reason: 'NONE'`.
2. **Empty target** → `TARGET_EMPTY`.
3. **Claims evaporated:** baseline has claims and target has 0 → `CLAIMS_EVAPORATED`.
4. **Claims substantially lost:** baseline has ≥ 2 claims and target count is **strictly less than** 50% of baseline (e.g., 2 → 1 does not trigger) → `CLAIMS_SUBSTANTIALLY_LOST`.
5. **Facts preamble lost:** baseline has ≥ 2 fact paragraphs, target has > 0, and target opens with boilerplate (`卷内暂无`, `暂无借条`, `双方未约定`, `未约定`, `经原告多次催要`, `催告后`, `为此，原告`, `特向贵院`) absent from the baseline's first paragraph → `FACTS_PREAMBLE_LOST`.
6. **Severe length cliff:** baseline substantive length ≥ 100 and target length < 35% of baseline → `SEVERE_LENGTH_CLIFF`.
7. **Otherwise** → `isTruncated: false`, `reason: 'NONE'`.

Returned counts and `details` are for logging and auditing. This function is a **heuristic quality gate** answering only whether output looks truncated — it is not legal advice. Any threshold or boilerplate adjustment must be accompanied by test fixtures.

## Usage example

```ts
import {
  normalizeLegalMarkdown,
  stripLeadingDocumentTitle,
  checkSectionIntegrity,
} from '@tilo-ui/content-kit/legal';

const normalized = normalizeLegalMarkdown(rawMarkdown);
const body = stripLeadingDocumentTitle(normalized, '民事起诉状');

const integrity = checkSectionIntegrity(baselineMarkdown, body);
if (integrity.isTruncated) {
  // Retry / fallback / alert according to reason rather than publishing truncated text
  console.warn(integrity.reason, integrity.details);
}
```

Typical pipeline placement:

- Standardized backend output → before frontend render: `stripLeadingDocumentTitle` → `normalizeLegalMarkdown`;
- LLM rewrite / truncation gate: `extractLegalSections` + `checkSectionIntegrity`;
- Non-Markdown preview paths: `legalSectionHeadingHtml` for standalone labels.

## Maintenance conventions

- **Stay pure:** no IO, no global mutable state, no DOM access; reuse helpers in this directory first.
- **Strict equality for title matching:** do not use substring matching (`includes`) to avoid removing similar titles.
- **Narrow HTML transforms:** never strip tags blindly; protect containers with `align` / `text-align` and never rewrite table internals.
- **Tighten rather than loosen guards:** length bounds (4–30 chars), punctuation exclusions, and ordinal checks prevent false positives; add regression samples before relaxing them.
- **Preserve alignment round-trip contract:** `<div align="center|right">` preservation pairs with `/convert`'s `ensureHtml` / `htmlToMarkdown`; verify the round-trip after any change.
- **Maintain idempotency:** `normalizeLegalMarkdown(normalizeLegalMarkdown(x))` must equal a single pass; new regexes must not swallow existing newlines or inject duplicate blank lines.
- **Public API changes:** run `pnpm api:update` to refresh `api/legal.api.md` after verifying `pnpm api:check`.

## Tests

Related suites:

- `tests/legal-sub-heading.spec.ts` — level-3 heading detection, false-positive prevention, escaped underscore healing;
- `tests/section-integrity.spec.ts` — section extraction, evaporated claims, lost facts preamble checks;
- `tests/contentUtils-align.spec.ts` — alignment container preservation, shell unwrapping, and table structure fidelity;
- `tests/legal-normalize.spec.ts` — normalization idempotency, nested containers, table-cell protection, and malformed container preservation.

```bash
cd sdks/tilo-content-kit
pnpm vitest run tests/legal-sub-heading.spec.ts tests/section-integrity.spec.ts tests/contentUtils-align.spec.ts tests/legal-normalize.spec.ts
pnpm typecheck
```
