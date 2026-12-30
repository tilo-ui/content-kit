# API 快照：@tilo-ui/content-kit/convert

> 自动生成，请勿手改。刷新：`pnpm api:update`。校验：`pnpm api:check`。

<!-- 类型摘要 sha256:dc2082d42a2a0cf1 -->

## 运行时导出符号

- `CONTENT_KIT_VERSION`
- `ensureHtml`
- `ensureInlineHtml`
- `ensureSelectionHtml`
- `htmlToMarkdown`
- `projectDocxHtmlToMarkdown`

## 类型声明（归一化，含本地共享 chunk）

```ts
export { C as CONTENT_KIT_VERSION } from './version.js';
export { e as ensureHtml, a as ensureInlineHtml, b as ensureSelectionHtml, h as htmlToMarkdown } from './convert.js';

/**
 * docx-projection — Word 转换 HTML 到 Markdown + 结构化复杂表的投影纯函数
 *
 * 设计要点：
 * - 提取 `<style>` 中的居中/右对齐、底纹、字色与加粗类映射；
 * - 简单表规范化 `<thead>` 交由 `htmlToMarkdown` 转标准 GFM；
 * - 含 `colspan > 1` / `rowspan > 1` / 嵌套表的复杂表提取为 `DocxRichTable` 结构体，
 *   以 `<docx-table id="tN">` 占位，对齐容器转为 `<align-block dir="...">`；
 * - SSR 环境（无 `DOMParser`）或异常输入安全返回空结果，不抛异常。
 */
interface DocxRichCell {
    lines: string[];
    isHeader: boolean;
    colSpan: number;
    rowSpan: number;
    align?: 'left' | 'center' | 'right';
    bg?: string;
    color?: string;
    bold?: boolean;
    nestedTables?: DocxRichTable[];
}
interface DocxRichRow {
    isHeaderRow: boolean;
    cells: DocxRichCell[];
}
interface DocxRichTable {
    colWidthsPct?: number[];
    rows: DocxRichRow[];
}
interface DocxProjectionResult {
    markdown: string;
    tables: Record<string, DocxRichTable>;
}
/**
 * 将 Docxodus 产出的 HTML 投影为 Markdown 与结构化复杂表映射。
 */
declare function projectDocxHtmlToMarkdown(fullHtml: string): DocxProjectionResult;

export { type DocxProjectionResult, type DocxRichCell, type DocxRichRow, type DocxRichTable, projectDocxHtmlToMarkdown };

import './chunk.js';
export { projectDocxHtmlToMarkdown } from './chunk.js';
export { ensureHtml, ensureInlineHtml, ensureSelectionHtml, htmlToMarkdown } from './chunk.js';
import './chunk.js';
export { CONTENT_KIT_VERSION } from './chunk.js';
//# sourceMappingURL=convert.js.map
//# sourceMappingURL=convert.js.map
```
