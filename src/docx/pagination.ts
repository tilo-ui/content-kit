/**
 * pagination — 零外部依赖的客户端 Word 版面分页排版引擎
 *
 * 背景：
 * - `docxodus` 在 `paginationMode: 1` 下仅输出隐藏的 `#pagination-staging`
 *   （含 `[data-section-index]` 分节几何尺寸与 `#pagination-hf-registry` 页眉页脚）
 *   以及空的 `#pagination-container`，不含内联 `<script>`；
 * - 本引擎在 iframe 文档内将内容排版为独立纸张盒 `.page-box`，支持：
 *   1. 多节横竖混排（如竖排 A4 正文 + 横排 A4 附表）；
 *   2. 首页 / 默认 / 偶数页页眉页脚挂载与兜底页码；
 *   3. 显式分页符（`.page-break` / `[data-page-break]` / `break-before: page`）；
 *   4. 超长表格按行跨页拆分并复制表头；
 *   5. 按容器宽度自适应等比缩放且外层 `.tk-docx-page-slot` 精确贴合缩放后尺寸；
 *   6. 重复调用幂等（不丢内容、不生成重复页）。
 */

import { getDocxMessages } from './i18n';
import type { DocxLocale } from './types';

const PT_TO_PX = 96 / 72;
const DEFAULT_A4_WIDTH_PT = 595.3;
const DEFAULT_A4_HEIGHT_PT = 841.9;
const DEFAULT_MARGIN_PT = 54;
const DEFAULT_HEADER_FOOTER_PT = 28;
const CANVAS_HORIZONTAL_PADDING_PX = 32;
const MIN_SCALE = 0.35;
const MAX_SCALE = 1;

export interface DocxPageInfo {
  pageNumber: number;
  sectionIndex: number;
  widthPt: number;
  heightPt: number;
  orientation: 'portrait' | 'landscape';
  element: HTMLElement;
}

export interface DocxPaginationResult {
  totalPages: number;
  pages: DocxPageInfo[];
}

export interface DocxPaginationOptions {
  viewportWidthPx?: number;
  locale?: DocxLocale;
}

interface SectionGeometry {
  sectionIndex: number;
  pageWidthPt: number;
  pageHeightPt: number;
  marginTopPt: number;
  marginRightPt: number;
  marginBottomPt: number;
  marginLeftPt: number;
  headerHeightPt: number;
  footerHeightPt: number;
  pageWidthPx: number;
  pageHeightPx: number;
  contentTopPx: number;
  contentBottomPx: number;
  contentLeftPx: number;
  contentWidthPx: number;
  contentHeightPx: number;
  orientation: 'portrait' | 'landscape';
}

interface HeaderFooterMap {
  headerDefault?: HTMLElement;
  headerFirst?: HTMLElement;
  headerEven?: HTMLElement;
  footerDefault?: HTMLElement;
  footerFirst?: HTMLElement;
  footerEven?: HTMLElement;
}

function readNumAttr(el: Element, name: string, fallback: number): number {
  const raw = el.getAttribute(name);
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function readSectionGeometry(el: Element, fallbackIndex: number): SectionGeometry {
  const sectionIndex = Number.parseInt(el.getAttribute('data-section-index') || '', 10);
  const resolvedIndex = Number.isFinite(sectionIndex) ? sectionIndex : fallbackIndex;
  const pageWidthPt = readNumAttr(el, 'data-page-width', DEFAULT_A4_WIDTH_PT);
  const pageHeightPt = readNumAttr(el, 'data-page-height', DEFAULT_A4_HEIGHT_PT);
  const marginTopPt = readNumAttr(el, 'data-margin-top', DEFAULT_MARGIN_PT);
  const marginRightPt = readNumAttr(el, 'data-margin-right', DEFAULT_MARGIN_PT);
  const marginBottomPt = readNumAttr(el, 'data-margin-bottom', DEFAULT_MARGIN_PT);
  const marginLeftPt = readNumAttr(el, 'data-margin-left', DEFAULT_MARGIN_PT);
  const headerHeightPt = readNumAttr(el, 'data-header-height', DEFAULT_HEADER_FOOTER_PT);
  const footerHeightPt = readNumAttr(el, 'data-footer-height', DEFAULT_HEADER_FOOTER_PT);

  const rawContentWidthPt = readNumAttr(
    el,
    'data-content-width',
    Math.max(120, pageWidthPt - marginLeftPt - marginRightPt),
  );
  const rawContentHeightPt = readNumAttr(
    el,
    'data-content-height',
    Math.max(120, pageHeightPt - marginTopPt - marginBottomPt),
  );

  const pageWidthPx = Math.round(pageWidthPt * PT_TO_PX);
  const pageHeightPx = Math.round(pageHeightPt * PT_TO_PX);
  const contentLeftPx = Math.round(marginLeftPt * PT_TO_PX);
  const contentTopPx = Math.round(marginTopPt * PT_TO_PX);
  const contentBottomPx = Math.round(marginBottomPt * PT_TO_PX);
  const contentWidthPx = Math.max(120, Math.round(rawContentWidthPt * PT_TO_PX));
  const contentHeightPx = Math.max(120, Math.round(rawContentHeightPt * PT_TO_PX));

  return {
    sectionIndex: resolvedIndex,
    pageWidthPt,
    pageHeightPt,
    marginTopPt,
    marginRightPt,
    marginBottomPt,
    marginLeftPt,
    headerHeightPt,
    footerHeightPt,
    pageWidthPx,
    pageHeightPx,
    contentTopPx,
    contentBottomPx,
    contentLeftPx,
    contentWidthPx,
    contentHeightPx,
    orientation: pageWidthPt > pageHeightPt ? 'landscape' : 'portrait',
  };
}

function parseHeaderFooterRegistry(staging: Element | null): Map<number, HeaderFooterMap> {
  const map = new Map<number, HeaderFooterMap>();
  if (!staging) return map;
  const registry = staging.querySelector('#pagination-hf-registry');
  if (!registry) return map;

  for (const child of Array.from(registry.children)) {
    const secStr = child.getAttribute('data-section');
    const hfType = child.getAttribute('data-hf-type');
    if (secStr === null || !hfType) continue;
    const secIdx = Number.parseInt(secStr, 10);
    if (!Number.isFinite(secIdx)) continue;
    const entry = map.get(secIdx) ?? {};
    const htmlEl = child as HTMLElement;
    if (hfType === 'header-default') entry.headerDefault = htmlEl;
    else if (hfType === 'header-first') entry.headerFirst = htmlEl;
    else if (hfType === 'header-even') entry.headerEven = htmlEl;
    else if (hfType === 'footer-default') entry.footerDefault = htmlEl;
    else if (hfType === 'footer-first') entry.footerFirst = htmlEl;
    else if (hfType === 'footer-even') entry.footerEven = htmlEl;
    map.set(secIdx, entry);
  }
  return map;
}

function isExplicitPageBreak(el: HTMLElement): boolean {
  if (el.classList.contains('page-break') || el.getAttribute('data-page-break') === 'true') {
    return true;
  }
  const styleAttr = el.getAttribute('style') || '';
  return /(?:page-break-before|break-before)\s*:\s*(?:always|page)/i.test(styleAttr);
}

function isMeaningfulBlock(el: Element): el is HTMLElement {
  const tag = el.tagName.toUpperCase();
  if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'META' || tag === 'LINK') return false;
  if (el.id === 'pagination-hf-registry' || el.id === 'pagination-container') return false;
  if (el.classList.contains('tk-docx-page-container')) return false;
  if (el.getAttribute('data-tk-paginated-source') === 'true') return false;
  if (el.classList.contains('page-break') || el.getAttribute('data-page-break') === 'true') {
    return true;
  }
  const text = (el.textContent || '').trim();
  if (text.length > 0) return true;
  return Boolean(el.querySelector('img, svg, table, hr, br'));
}

function measureElementHeight(el: HTMLElement): number {
  const rectHeight = el.getBoundingClientRect?.().height || 0;
  if (rectHeight > 0) return Math.ceil(rectHeight);
  const offsetHeight = el.offsetHeight || 0;
  if (offsetHeight > 0) return Math.ceil(offsetHeight);
  // JSDOM / 离线无布局环境下的保守估算，保证分页逻辑与测试可预测
  const tag = el.tagName.toUpperCase();
  if (tag === 'TABLE') {
    const rowCount = el.querySelectorAll('tr').length || 1;
    return rowCount * 32;
  }
  const textLen = (el.textContent || '').trim().length;
  if (textLen === 0) return 16;
  const estLines = Math.max(1, Math.ceil(textLen / 38));
  return estLines * 24 + 8;
}

function getDirectTableSections(table: HTMLTableElement): {
  colgroup: Element | null;
  headerRows: HTMLTableRowElement[];
  bodyRows: HTMLTableRowElement[];
} {
  let colgroup: Element | null = null;
  const headerRows: HTMLTableRowElement[] = [];
  const bodyRows: HTMLTableRowElement[] = [];

  for (const child of Array.from(table.children)) {
    const tag = child.tagName.toUpperCase();
    if (tag === 'COLGROUP') {
      colgroup = child;
    } else if (tag === 'THEAD') {
      for (const tr of Array.from(child.children)) {
        if (tr.tagName.toUpperCase() === 'TR') headerRows.push(tr as HTMLTableRowElement);
      }
    } else if (tag === 'TBODY' || tag === 'TFOOT') {
      for (const tr of Array.from(child.children)) {
        if (tr.tagName.toUpperCase() === 'TR') {
          const row = tr as HTMLTableRowElement;
          if (row.getAttribute('data-docx-header-row') === 'true' && headerRows.length === 0) {
            headerRows.push(row);
          } else {
            bodyRows.push(row);
          }
        }
      }
    } else if (tag === 'TR') {
      const row = child as HTMLTableRowElement;
      if (row.getAttribute('data-docx-header-row') === 'true' && headerRows.length === 0) {
        headerRows.push(row);
      } else {
        bodyRows.push(row);
      }
    }
  }

  return { colgroup, headerRows, bodyRows };
}

function buildTableSlice(
  doc: Document,
  sourceTable: HTMLTableElement,
  colgroup: Element | null,
  headerRows: HTMLTableRowElement[],
  rows: HTMLTableRowElement[],
): HTMLTableElement {
  const slice = doc.createElement('table');
  if (sourceTable.className) slice.className = sourceTable.className;
  const styleAttr = sourceTable.getAttribute('style');
  if (styleAttr) slice.setAttribute('style', styleAttr);
  if (sourceTable.hasAttribute('border')) {
    slice.setAttribute('border', sourceTable.getAttribute('border') || '1');
  }
  if (colgroup) slice.appendChild(colgroup.cloneNode(true));
  if (headerRows.length > 0) {
    const thead = doc.createElement('thead');
    for (const hr of headerRows) thead.appendChild(hr.cloneNode(true));
    slice.appendChild(thead);
  }
  const tbody = doc.createElement('tbody');
  for (const r of rows) tbody.appendChild(r.cloneNode(true));
  slice.appendChild(tbody);
  return slice;
}

function pickHeaderOrFooter(
  hf: HeaderFooterMap | undefined,
  kind: 'header' | 'footer',
  isFirstInSection: boolean,
  pageNumber: number,
): HTMLElement | undefined {
  if (!hf) return undefined;
  const isEven = pageNumber % 2 === 0;
  if (kind === 'header') {
    if (isFirstInSection && hf.headerFirst) return hf.headerFirst;
    if (isEven && hf.headerEven) return hf.headerEven;
    return hf.headerDefault;
  }
  if (isFirstInSection && hf.footerFirst) return hf.footerFirst;
  if (isEven && hf.footerEven) return hf.footerEven;
  return hf.footerDefault;
}

function hasNonEmptyContent(el: HTMLElement | undefined): boolean {
  if (!el) return false;
  return (el.textContent || '').trim().length > 0 || Boolean(el.querySelector('img, svg, table'));
}

function createPageScaffold(
  doc: Document,
  geometry: SectionGeometry,
  pageNumber: number,
  hf: HeaderFooterMap | undefined,
  isFirstInSection: boolean,
): { slot: HTMLElement; box: HTMLElement; content: HTMLElement } {
  const slot = doc.createElement('div');
  slot.className = 'tk-docx-page-slot';
  slot.setAttribute('data-page-slot', String(pageNumber));

  const box = doc.createElement('div');
  box.className = 'page-box';
  box.setAttribute('data-page-number', String(pageNumber));
  box.setAttribute('data-section-index', String(geometry.sectionIndex));
  box.setAttribute('data-orientation', geometry.orientation);
  box.setAttribute('data-page-width-px', String(geometry.pageWidthPx));
  box.setAttribute('data-page-height-px', String(geometry.pageHeightPx));
  box.style.width = `${geometry.pageWidthPx}px`;
  box.style.height = `${geometry.pageHeightPx}px`;

  const headerSrc = pickHeaderOrFooter(hf, 'header', isFirstInSection, pageNumber);
  if (hasNonEmptyContent(headerSrc) && headerSrc) {
    const header = doc.createElement('div');
    header.className = 'page-header';
    header.style.left = `${geometry.contentLeftPx}px`;
    header.style.width = `${geometry.contentWidthPx}px`;
    header.style.top = `${Math.max(8, Math.round(geometry.headerHeightPt * PT_TO_PX * 0.45))}px`;
    header.style.maxHeight = `${Math.max(24, geometry.contentTopPx - 8)}px`;
    for (const child of Array.from(headerSrc.childNodes)) {
      header.appendChild(child.cloneNode(true));
    }
    box.appendChild(header);
  }

  const content = doc.createElement('div');
  content.className = 'page-content';
  content.style.top = `${geometry.contentTopPx}px`;
  content.style.left = `${geometry.contentLeftPx}px`;
  content.style.width = `${geometry.contentWidthPx}px`;
  content.style.height = `${geometry.contentHeightPx}px`;
  box.appendChild(content);

  const footerSrc = pickHeaderOrFooter(hf, 'footer', isFirstInSection, pageNumber);
  if (hasNonEmptyContent(footerSrc) && footerSrc) {
    const footer = doc.createElement('div');
    footer.className = 'page-footer';
    footer.style.left = `${geometry.contentLeftPx}px`;
    footer.style.width = `${geometry.contentWidthPx}px`;
    footer.style.bottom = `${Math.max(8, Math.round(geometry.footerHeightPt * PT_TO_PX * 0.45))}px`;
    footer.style.maxHeight = `${Math.max(24, geometry.contentBottomPx - 8)}px`;
    for (const child of Array.from(footerSrc.childNodes)) {
      footer.appendChild(child.cloneNode(true));
    }
    box.appendChild(footer);
  } else {
    const num = doc.createElement('div');
    num.className = 'page-number';
    num.textContent = String(pageNumber);
    box.appendChild(num);
  }

  slot.appendChild(box);
  return { slot, box, content };
}

function ensureSourceAndContainer(doc: Document): {
  sourceRoot: HTMLElement;
  container: HTMLElement;
  isDocxodusStaging: boolean;
} {
  const existingStaging = doc.getElementById('pagination-staging') as HTMLElement | null;
  const existingContainer = doc.getElementById('pagination-container') as HTMLElement | null;
  if (existingStaging && existingContainer) {
    return {
      sourceRoot: existingStaging,
      container: existingContainer,
      isDocxodusStaging: true,
    };
  }

  let sourceRoot = doc.querySelector<HTMLElement>('[data-tk-paginated-source="true"]');
  if (!sourceRoot) {
    sourceRoot = doc.createElement('div');
    sourceRoot.setAttribute('data-tk-paginated-source', 'true');
    sourceRoot.style.display = 'none';
    const existingNodes = Array.from(doc.body.children).filter(
      (el) => !el.classList.contains('tk-docx-page-container'),
    );
    for (const node of existingNodes) {
      sourceRoot.appendChild(node);
    }
    doc.body.appendChild(sourceRoot);
  }

  let container = doc.querySelector<HTMLElement>('.tk-docx-page-container');
  if (!container) {
    container = doc.createElement('div');
    container.className = 'tk-docx-page-container';
    doc.body.appendChild(container);
  }

  return { sourceRoot, container, isDocxodusStaging: false };
}

function collectSections(sourceRoot: HTMLElement): Array<{
  geometry: SectionGeometry;
  blocks: HTMLElement[];
}> {
  const directSections = Array.from(sourceRoot.children).filter(
    (el): el is HTMLElement => el.hasAttribute('data-section-index'),
  );
  if (directSections.length > 0) {
    return directSections.map((secEl, idx) => ({
      geometry: readSectionGeometry(secEl, idx),
      blocks: Array.from(secEl.children).filter(isMeaningfulBlock),
    }));
  }

  const blocks = Array.from(sourceRoot.children).filter(isMeaningfulBlock);
  return [
    {
      geometry: readSectionGeometry(sourceRoot, 0),
      blocks,
    },
  ];
}

/** 按宿主可用宽度重算每张纸张盒的等比缩放因子与外层槽尺寸。 */
export function rescalePaginatedPages(doc: Document, viewportWidthPx?: number): void {
  const container =
    doc.getElementById('pagination-container') ||
    doc.querySelector<HTMLElement>('.tk-docx-page-container');
  if (!container) return;

  const fallbackWidth =
    doc.defaultView?.innerWidth ||
    doc.documentElement?.clientWidth ||
    container.clientWidth ||
    820;
  const effectiveViewport = viewportWidthPx && viewportWidthPx > 0 ? viewportWidthPx : fallbackWidth;
  const availableWidth = Math.max(240, effectiveViewport - CANVAS_HORIZONTAL_PADDING_PX);

  const slots = Array.from(container.querySelectorAll<HTMLElement>('.tk-docx-page-slot'));
  for (const slot of slots) {
    const box = slot.querySelector<HTMLElement>('.page-box');
    if (!box) continue;
    const widthPx = readNumAttr(box, 'data-page-width-px', Math.round(DEFAULT_A4_WIDTH_PT * PT_TO_PX));
    const heightPx = readNumAttr(box, 'data-page-height-px', Math.round(DEFAULT_A4_HEIGHT_PT * PT_TO_PX));
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, availableWidth / widthPx));

    slot.style.width = `${Math.ceil(widthPx * scale)}px`;
    slot.style.height = `${Math.ceil(heightPx * scale)}px`;
    box.style.transform = scale < 0.999 ? `scale(${scale.toFixed(4)})` : 'none';
    box.style.transformOrigin = 'top left';
  }
}

/**
 * 将 iframe 内的 Word HTML 排版为真实分页纸张盒 `.page-box`。
 * 幂等可重复调用：先清空旧页再从源容器重新排版。
 */
export function paginateDocxDocument(
  doc: Document,
  options: DocxPaginationOptions = {},
): DocxPaginationResult {
  if (!doc?.body) return { totalPages: 0, pages: [] };

  doc.documentElement?.classList.add('tk-docx-paginated');
  const { sourceRoot, container, isDocxodusStaging } = ensureSourceAndContainer(doc);
  const hfMap = isDocxodusStaging ? parseHeaderFooterRegistry(sourceRoot) : new Map();
  const sections = collectSections(sourceRoot);

  // 临时开启可见测量容器以便浏览器准确计算分块高度
  const measureHost = doc.createElement('div');
  measureHost.style.position = 'absolute';
  measureHost.style.left = '-99999px';
  measureHost.style.top = '0';
  measureHost.style.visibility = 'hidden';
  measureHost.style.pointerEvents = 'none';
  doc.body.appendChild(measureHost);

  container.innerHTML = '';
  const pages: DocxPageInfo[] = [];

  try {
    for (const sec of sections) {
      const { geometry, blocks } = sec;
      const hf = hfMap.get(geometry.sectionIndex);
      measureHost.style.width = `${geometry.contentWidthPx}px`;

      let isFirstInSection = true;
      let currentPage = createPageScaffold(doc, geometry, pages.length + 1, hf, isFirstInSection);
      let usedHeightPx = 0;

      const commitCurrentPage = () => {
        if (currentPage.content.children.length === 0) return;
        container.appendChild(currentPage.slot);
        pages.push({
          pageNumber: pages.length + 1,
          sectionIndex: geometry.sectionIndex,
          widthPt: geometry.pageWidthPt,
          heightPt: geometry.pageHeightPt,
          orientation: geometry.orientation,
          element: currentPage.box,
        });
        isFirstInSection = false;
      };

      const startNewPage = () => {
        commitCurrentPage();
        currentPage = createPageScaffold(doc, geometry, pages.length + 1, hf, isFirstInSection);
        usedHeightPx = 0;
      };

      // 批量测量本节全部非纯分页符块高度（每节仅触发 1 次强制布局；表格同步采集表头与行高避免二次克隆）
      measureHost.innerHTML = '';
      const measuredBlocks: Array<{ block: HTMLElement; wrapper: HTMLElement; cloned: HTMLElement }> = [];
      for (const block of blocks) {
        if (
          block.classList.contains('page-break') ||
          block.getAttribute('data-page-break') === 'true'
        ) {
          continue;
        }
        const wrapper = doc.createElement('div');
        wrapper.style.display = 'flow-root';
        const cloned = block.cloneNode(true) as HTMLElement;
        wrapper.appendChild(cloned);
        measureHost.appendChild(wrapper);
        measuredBlocks.push({ block, wrapper, cloned });
      }
      const blockHeights = new Map<HTMLElement, number>();
      const clonedBlocks = new Map<HTMLElement, HTMLElement>();
      const tableMeasurements = new Map<
        HTMLElement,
        { headerHeight: number; rowHeights: number[] }
      >();
      for (const { block, wrapper, cloned } of measuredBlocks) {
        const h = measureElementHeight(wrapper);
        blockHeights.set(block, h);
        clonedBlocks.set(block, cloned);
        if (block.tagName.toUpperCase() === 'TABLE' && h > geometry.contentHeightPx) {
          const clonedTable = wrapper.firstElementChild as HTMLTableElement | null;
          if (clonedTable) {
            const { headerRows: pHeaders, bodyRows: pBodyRows } = getDirectTableSections(clonedTable);
            let headerHeight = 0;
            for (const hr of pHeaders) headerHeight += measureElementHeight(hr);
            const rowHeights = pBodyRows.map((tr) => Math.max(20, measureElementHeight(tr)));
            tableMeasurements.set(block, { headerHeight, rowHeights });
          }
        }
      }
      measureHost.innerHTML = '';

      for (const block of blocks) {
        if (isExplicitPageBreak(block)) {
          if (currentPage.content.children.length > 0) {
            startNewPage();
          }
          if (block.classList.contains('page-break') || block.getAttribute('data-page-break') === 'true') {
            continue;
          }
        }

        const blockHeight = blockHeights.get(block) ?? 0;

        // 超长表格按直系行跨页拆分并复制表头（直接复用上述单次批量测量的表头与行高）
        if (block.tagName.toUpperCase() === 'TABLE' && blockHeight > geometry.contentHeightPx) {
          const tableEl = block as unknown as HTMLTableElement;
          const { colgroup, headerRows, bodyRows } = getDirectTableSections(tableEl);
          const measured = tableMeasurements.get(block);
          if (bodyRows.length > 1 && measured && measured.rowHeights.length === bodyRows.length) {
            const { headerHeight, rowHeights } = measured;

            let pendingRows: HTMLTableRowElement[] = [];
            let sliceHeight = headerHeight;

            for (let i = 0; i < bodyRows.length; i++) {
              const row = bodyRows[i];
              const rowHeight = rowHeights[i];

              const remainingOnPage = geometry.contentHeightPx - usedHeightPx;
              if (
                pendingRows.length > 0 &&
                sliceHeight + rowHeight > remainingOnPage
              ) {
                currentPage.content.appendChild(
                  buildTableSlice(doc, tableEl, colgroup, headerRows, pendingRows),
                );
                startNewPage();
                pendingRows = [];
                sliceHeight = headerHeight;
              } else if (
                pendingRows.length === 0 &&
                currentPage.content.children.length > 0 &&
                headerHeight + rowHeight > remainingOnPage
              ) {
                startNewPage();
              }

              pendingRows.push(row);
              sliceHeight += rowHeight;
            }

            if (pendingRows.length > 0) {
              currentPage.content.appendChild(
                buildTableSlice(doc, tableEl, colgroup, headerRows, pendingRows),
              );
              usedHeightPx += sliceHeight;
            }
            continue;
          }
        }

        if (
          usedHeightPx > 0 &&
          usedHeightPx + blockHeight > geometry.contentHeightPx
        ) {
          startNewPage();
        }

        const reusableClone = clonedBlocks.get(block);
        currentPage.content.appendChild(reusableClone ?? block.cloneNode(true));
        usedHeightPx += blockHeight;
      }

      commitCurrentPage();
    }

    // 兜底空白文档至少保留 1 页
    if (pages.length === 0 && sections.length > 0) {
      const geo = sections[0].geometry;
      const blank = createPageScaffold(doc, geo, 1, hfMap.get(geo.sectionIndex), true);
      container.appendChild(blank.slot);
      pages.push({
        pageNumber: 1,
        sectionIndex: geo.sectionIndex,
        widthPt: geo.pageWidthPt,
        heightPt: geo.pageHeightPt,
        orientation: geo.orientation,
        element: blank.box,
      });
    }

    // 统一补齐页码文案
    const total = pages.length;
    const t = getDocxMessages(options.locale);
    for (const page of pages) {
      const numEl = page.element.querySelector('.page-number');
      if (numEl) {
        numEl.textContent = t.pageFooter(page.pageNumber, total);
      }
    }
  } finally {
    measureHost.remove();
  }

  rescalePaginatedPages(doc, options.viewportWidthPx);
  return { totalPages: pages.length, pages };
}
