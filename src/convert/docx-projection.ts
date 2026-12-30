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

import { sanitizeHtml } from '../content/sanitizeHtml';
import { htmlToMarkdown } from './convert';

export interface DocxRichCell {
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

export interface DocxRichRow {
  isHeaderRow: boolean;
  cells: DocxRichCell[];
}

export interface DocxRichTable {
  colWidthsPct?: number[];
  rows: DocxRichRow[];
}

export interface DocxProjectionResult {
  markdown: string;
  tables: Record<string, DocxRichTable>;
}

interface DocxStyleMap {
  alignByClass: Map<string, 'center' | 'right'>;
  bgByClass: Map<string, string>;
  colorByClass: Map<string, string>;
  boldClasses: Set<string>;
}

function extractDocxStyles(fullHtml: string): DocxStyleMap {
  const alignByClass = new Map<string, 'center' | 'right'>();
  const bgByClass = new Map<string, string>();
  const colorByClass = new Map<string, string>();
  const boldClasses = new Set<string>();

  const styleBlocks = fullHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [];
  for (const blk of styleBlocks) {
    const css = blk.replace(/<\/?style[^>]*>/gi, '');
    const ruleRe = /([^{}]+)\{([^{}]+)\}/g;
    let m: RegExpExecArray | null;
    while ((m = ruleRe.exec(css)) !== null) {
      const sel = m[1];
      const decl = m[2];
      const classes: string[] = [];
      const classRe = /\.([a-zA-Z0-9_-]+)/g;
      let cm: RegExpExecArray | null;
      while ((cm = classRe.exec(sel)) !== null) {
        classes.push(cm[1]);
      }
      if (classes.length === 0) continue;

      const am = /text-align\s*:\s*(center|right)/i.exec(decl);
      if (am) {
        const dir = am[1].toLowerCase() === 'right' ? 'right' : 'center';
        for (const cls of classes) alignByClass.set(cls, dir);
      }

      const bgm = /(?:^|;)\s*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i.exec(
        decl,
      );
      if (bgm) {
        const bg = bgm[1].trim();
        for (const cls of classes) bgByClass.set(cls, bg);
      }

      const clm = /(?:^|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i.exec(decl);
      if (clm) {
        const color = clm[1].trim();
        for (const cls of classes) colorByClass.set(cls, color);
      }

      if (/font-weight\s*:\s*(bold|bolder|[6-9]00)\b/i.test(decl)) {
        for (const cls of classes) boldClasses.add(cls);
      }
    }
  }
  return { alignByClass, bgByClass, colorByClass, boldClasses };
}

function cleanDocText(raw: string): string {
  return (raw || '').replace(/\u200e|\u200f|\ufeff/g, '').replace(/\s+/g, ' ').trim();
}

function parseWidthNumber(raw: string | null): number | null {
  if (!raw) return null;
  const m = /width\s*:\s*([\d.]+)\s*(pt|px|%)?/i.exec(raw);
  if (!m) return null;
  const n = Number.parseFloat(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getDirectTableRows(tbl: HTMLTableElement): HTMLTableRowElement[] {
  const rows: HTMLTableRowElement[] = [];
  for (const child of Array.from(tbl.children)) {
    const tag = child.tagName.toUpperCase();
    if (tag === 'TR') {
      rows.push(child as HTMLTableRowElement);
    } else if (tag === 'THEAD' || tag === 'TBODY' || tag === 'TFOOT') {
      for (const sc of Array.from(child.children)) {
        if (sc.tagName.toUpperCase() === 'TR') {
          rows.push(sc as HTMLTableRowElement);
        }
      }
    }
  }
  return rows;
}

function getDirectCols(tbl: HTMLTableElement): Element[] {
  const cols: Element[] = [];
  for (const child of Array.from(tbl.children)) {
    if (child.tagName.toUpperCase() === 'COLGROUP') {
      for (const c of Array.from(child.children)) {
        if (c.tagName.toUpperCase() === 'COL') cols.push(c);
      }
    }
  }
  return cols;
}

function resolveCellBg(cell: HTMLElement, styles: DocxStyleMap): string | undefined {
  const inlineStyle = cell.getAttribute('style') || '';
  const m = /(?:^|;)\s*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i.exec(
    inlineStyle,
  );
  if (m) return m[1].trim();
  for (const cls of Array.from(cell.classList)) {
    const hit = styles.bgByClass.get(cls);
    if (hit) return hit;
  }
  return undefined;
}

function resolveCellColor(cell: HTMLElement, styles: DocxStyleMap): string | undefined {
  const readColor = (el: Element): string | undefined => {
    const inlineStyle = el.getAttribute('style') || '';
    const m = /(?:^|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i.exec(inlineStyle);
    if (m) return m[1].trim();
    for (const cls of Array.from(el.classList)) {
      const hit = styles.colorByClass.get(cls);
      if (hit) return hit;
    }
    return undefined;
  };
  const self = readColor(cell);
  if (self) return self;
  for (const el of Array.from(cell.querySelectorAll('span, p, strong, b'))) {
    if (el.closest('td, th') !== cell) continue;
    if (!cleanDocText(el.textContent || '')) continue;
    const hit = readColor(el);
    if (hit) return hit;
  }
  return undefined;
}

function resolveCellBold(cell: HTMLElement, styles: DocxStyleMap): boolean {
  const isElBold = (el: Element): boolean => {
    if (el.tagName === 'STRONG' || el.tagName === 'B' || el.tagName === 'TH') return true;
    const inlineStyle = el.getAttribute('style') || '';
    if (/font-weight\s*:\s*(bold|bolder|[6-9]00)\b/i.test(inlineStyle)) return true;
    for (const cls of Array.from(el.classList)) {
      if (styles.boldClasses.has(cls)) return true;
    }
    return false;
  };
  if (isElBold(cell)) return true;
  const textRuns = Array.from(cell.querySelectorAll('span, strong, b, p')).filter(
    (el) =>
      el.closest('td, th') === cell &&
      cleanDocText(el.textContent || '').length > 0 &&
      el.children.length === 0,
  );
  return textRuns.length > 0 && textRuns.every(isElBold);
}

function resolveCellAlign(
  cell: HTMLElement,
  styles: DocxStyleMap,
): 'left' | 'center' | 'right' | undefined {
  const readAlign = (el: Element): 'left' | 'center' | 'right' | undefined => {
    const attr = (el.getAttribute('align') || '').toLowerCase();
    if (attr === 'center' || attr === 'right' || attr === 'left') return attr;
    const inlineStyle = el.getAttribute('style') || '';
    const m = /text-align\s*:\s*(center|right|left)/i.exec(inlineStyle);
    if (m) return m[1].toLowerCase() as 'left' | 'center' | 'right';
    for (const cls of Array.from(el.classList)) {
      const hit = styles.alignByClass.get(cls);
      if (hit) return hit;
    }
    return undefined;
  };
  const direct = readAlign(cell);
  if (direct) return direct;
  const firstP = Array.from(cell.children).find((el) => el.tagName === 'P');
  return firstP ? readAlign(firstP) : undefined;
}

function extractCellLines(cell: HTMLElement): string[] {
  const lines: string[] = [];
  const directBlocks = Array.from(cell.children).filter(
    (el) => el.tagName !== 'TABLE' && el.tagName !== 'COLGROUP',
  );
  if (directBlocks.length === 0) {
    const txt = cleanDocText(cell.textContent || '');
    return txt ? [txt] : [];
  }
  for (const blk of directBlocks) {
    if (blk.querySelector('table')) {
      const clone = blk.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('table').forEach((t) => t.remove());
      const txt = cleanDocText(clone.textContent || '');
      if (txt) lines.push(txt);
    } else {
      const txt = cleanDocText(blk.textContent || '');
      if (txt) lines.push(txt);
    }
  }
  return lines;
}

function parseRichTable(tbl: HTMLTableElement, styles: DocxStyleMap): DocxRichTable {
  let colWidthsPct: number[] | undefined;
  const cols = getDirectCols(tbl);
  if (cols.length > 0) {
    const rawWidths = cols.map(
      (c) =>
        parseWidthNumber(c.getAttribute('style')) ??
        parseWidthNumber(c.getAttribute('width') ? `width:${c.getAttribute('width')}px` : null),
    );
    if (rawWidths.every((w): w is number => w !== null && w > 0)) {
      const total = rawWidths.reduce((a, b) => a + b, 0);
      if (total > 0) {
        colWidthsPct = rawWidths.map((w) => Math.round((w / total) * 10000) / 100);
      }
    }
  }

  const trs = getDirectTableRows(tbl);
  const rows: DocxRichRow[] = trs.map((tr) => {
    const isHeaderRow =
      tr.getAttribute('data-docx-header-row') === 'true' || tr.parentElement?.tagName === 'THEAD';
    const cellEls = Array.from(tr.children).filter(
      (el) => el.tagName === 'TD' || el.tagName === 'TH',
    ) as HTMLElement[];
    const cells: DocxRichCell[] = cellEls.map((cell) => {
      const colSpan = Math.max(1, Number.parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
      const rowSpan = Math.max(1, Number.parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
      const nestedEls = Array.from(cell.querySelectorAll('table')).filter(
        (t) => t.closest('td, th') === cell,
      ) as HTMLTableElement[];
      const nestedTables =
        nestedEls.length > 0 ? nestedEls.map((nt) => parseRichTable(nt, styles)) : undefined;
      return {
        lines: extractCellLines(cell),
        isHeader: isHeaderRow || cell.tagName === 'TH',
        colSpan,
        rowSpan,
        align: resolveCellAlign(cell, styles),
        bg: resolveCellBg(cell, styles),
        color: resolveCellColor(cell, styles),
        bold: resolveCellBold(cell, styles),
        nestedTables,
      };
    });
    return { isHeaderRow, cells };
  });

  return { colWidthsPct, rows };
}

function isComplexTable(tbl: HTMLTableElement): boolean {
  if (tbl.querySelector('table')) return true;
  for (const tr of getDirectTableRows(tbl)) {
    for (const el of Array.from(tr.children)) {
      if (el.tagName !== 'TD' && el.tagName !== 'TH') continue;
      const cs = Number.parseInt(el.getAttribute('colspan') || '1', 10) || 1;
      const rs = Number.parseInt(el.getAttribute('rowspan') || '1', 10) || 1;
      if (cs > 1 || rs > 1) return true;
    }
  }
  return false;
}

function ensureSimpleTableThead(doc: Document, tbl: HTMLTableElement): void {
  tbl.removeAttribute('align');
  const hasThead = Array.from(tbl.children).some((c) => c.tagName === 'THEAD');
  if (hasThead) return;
  const rows = getDirectTableRows(tbl);
  if (rows.length === 0) return;
  const cleanTbl = doc.createElement('table');
  const thead = doc.createElement('thead');
  const tbody = doc.createElement('tbody');
  rows.forEach((tr, rIdx) => {
    const newTr = doc.createElement('tr');
    Array.from(tr.children)
      .filter((el) => el.tagName === 'TD' || el.tagName === 'TH')
      .forEach((cell) => {
        const out = doc.createElement(rIdx === 0 ? 'th' : 'td');
        out.textContent = cleanDocText(cell.textContent || '');
        newTr.appendChild(out);
      });
    if (rIdx === 0) thead.appendChild(newTr);
    else tbody.appendChild(newTr);
  });
  cleanTbl.appendChild(thead);
  cleanTbl.appendChild(tbody);
  tbl.parentNode?.replaceChild(cleanTbl, tbl);
}

/**
 * 将 Docxodus 产出的 HTML 投影为 Markdown 与结构化复杂表映射。
 */
export function projectDocxHtmlToMarkdown(fullHtml: string): DocxProjectionResult {
  const tables: Record<string, DocxRichTable> = {};
  if (!fullHtml || typeof fullHtml !== 'string' || typeof DOMParser === 'undefined') {
    return { markdown: '', tables };
  }
  try {
    const styles = extractDocxStyles(fullHtml);
    const parser = new DOMParser();
    const rawDoc = parser.parseFromString(fullHtml, 'text/html');
    if (!rawDoc?.body) return { markdown: '', tables };

    // 将 CSS 类居中/右对齐下沉为内联 text-align
    rawDoc.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
      if (el.closest('table')) return;
      const htmlEl = el as HTMLElement;
      const existingAlign = (htmlEl.getAttribute('align') || '').toLowerCase();
      let dir: 'center' | 'right' | null =
        existingAlign === 'center' || existingAlign === 'right' ? existingAlign : null;
      if (!dir) {
        for (const cls of Array.from(htmlEl.classList)) {
          const hit = styles.alignByClass.get(cls);
          if (hit) {
            dir = hit;
            break;
          }
        }
      }
      if (dir && !/text-align\s*:/i.test(htmlEl.getAttribute('style') || '')) {
        const existingStyle = htmlEl.getAttribute('style') || '';
        htmlEl.setAttribute(
          'style',
          existingStyle ? `${existingStyle}; text-align: ${dir}` : `text-align: ${dir}`,
        );
      }
    });

    // 复杂表提取为结构化数据并替换为占位符，简单表规范化 thead
    const topTables = Array.from(rawDoc.body.querySelectorAll('table')).filter(
      (tbl) => !tbl.parentElement?.closest('table'),
    ) as HTMLTableElement[];
    let tableIdx = 0;
    for (const tbl of topTables) {
      if (isComplexTable(tbl)) {
        const id = `t${tableIdx}`;
        tables[id] = parseRichTable(tbl, styles);
        const marker = rawDoc.createElement('p');
        marker.textContent = `TILORICHTABLEPLACEHOLDER${tableIdx}END`;
        tbl.parentNode?.replaceChild(marker, tbl);
        tableIdx += 1;
      } else {
        ensureSimpleTableThead(rawDoc, tbl);
      }
    }

    rawDoc.querySelectorAll('div[align]').forEach((div) => {
      if (div.querySelector('table') || (div.textContent || '').includes('TILORICHTABLEPLACEHOLDER')) {
        div.removeAttribute('align');
      }
    });

    const sanitized = sanitizeHtml(rawDoc.body.innerHTML);
    const md = htmlToMarkdown(sanitized) || '';

    const markdown = md
      .replace(
        /<div\s+align=["'](center|right)["']>\s*([\s\S]*?)\s*<\/div>/gi,
        (_m, dir: string, inner: string) => {
          const cleaned = inner.trim();
          if (!cleaned) return '';
          return `\n\n<align-block dir="${dir.toLowerCase()}">\n\n${cleaned}\n\n</align-block>\n\n`;
        },
      )
      .replace(
        /TILORICHTABLEPLACEHOLDER(\d+)END/g,
        (_m, idx: string) => `\n\n<docx-table id="t${idx}">table</docx-table>\n\n`,
      )
      .trim();

    return { markdown, tables };
  } catch {
    return { markdown: '', tables: {} };
  }
}
