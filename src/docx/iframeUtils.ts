/**
 * iframeUtils — Word 预览 iframe 样式注入、高度自适应与宿主容器联动滚动工具
 */

import { stripAnchorPrefix } from './compareUtils';
import type { DocxLocale, DocxRevisionEntry } from './types';

const MIN_IFRAME_HEIGHT_PX = 480;
const IFRAME_HEIGHT_PADDING_PX = 24;

export const IFRAME_BASE_CSS = `
<style data-tk-docx-injected="true">
  html {
    margin: 0 !important;
    padding: 0 !important;
    height: auto !important;
  }
  html:not(.tk-docx-paginated) body {
    margin: 0 !important;
    padding: 28px 32px !important;
    height: auto !important;
    min-height: 0 !important;
    background: #ffffff !important;
    color: #111827 !important;
    font-family: "PingFang SC", "Hiragino Sans GB", "STHeiti", "Microsoft YaHei", -apple-system, sans-serif !important;
    line-height: 1.65;
  }
  html.tk-docx-paginated body {
    margin: 0 !important;
    padding: 0 !important;
    height: auto !important;
    min-height: 0 !important;
    background: #e5e7eb !important;
    color: #111827 !important;
    font-family: "PingFang SC", "Hiragino Sans GB", "STHeiti", "Microsoft YaHei", -apple-system, sans-serif !important;
    line-height: 1.65;
  }
  html.tk-docx-paginated .page-staging,
  html.tk-docx-paginated [data-tk-paginated-source="true"] {
    display: none !important;
  }
  html.tk-docx-paginated .page-container,
  html.tk-docx-paginated .tk-docx-page-container {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 20px !important;
    padding: 20px 16px !important;
    background: #e5e7eb !important;
    min-height: 0 !important;
  }
  .tk-docx-page-slot {
    position: relative;
    flex: 0 0 auto;
  }
  html.tk-docx-paginated .page-box {
    position: relative !important;
    background: #ffffff !important;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.14) !important;
    border-radius: 2px;
    overflow: hidden;
    box-sizing: border-box;
    transform-origin: top left;
  }
  html.tk-docx-paginated .page-content {
    position: absolute;
    overflow: hidden;
    box-sizing: border-box;
  }
  html.tk-docx-paginated .page-header,
  html.tk-docx-paginated .page-footer {
    position: absolute;
    overflow: hidden;
    box-sizing: border-box;
    font-size: 11px;
    color: #6b7280;
  }
  html.tk-docx-paginated .page-number {
    position: absolute;
    bottom: 12px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 11px;
    color: #6b7280;
    pointer-events: none;
  }
  table { border-collapse: collapse; max-width: 100% !important; }
  img { max-width: 100% !important; height: auto !important; }
  ins, .docx-ins {
    text-decoration: underline !important;
    color: #15803d !important;
    background: #dcfce7 !important;
  }
  del, .docx-del {
    text-decoration: line-through !important;
    color: #b91c1c !important;
    background: #fee2e2 !important;
  }
  span.comment-highlight {
    background: rgba(250, 204, 21, 0.28);
    border-bottom: 1.5px solid #ca8a04;
    border-radius: 2px;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  html.tk-docx-hide-comments span.comment-highlight {
    background: transparent !important;
    border-bottom: none !important;
    cursor: text !important;
  }
  html.tk-docx-hide-comments a.comment-marker,
  html.tk-docx-hide-comments aside.comments-section {
    display: none !important;
  }
  .tk-docx-active-hit {
    outline: 2px solid #d97706 !important;
    background: rgba(253, 224, 71, 0.55) !important;
    border-radius: 3px;
  }
</style>
`;

/** 注入基础排版、分页纸张样式与修订/批注样式；批注显隐由 html class 控制，避免重载 iframe。 */
export function buildIframeSrcDoc(
  rawHtml: string,
  paginated = false,
  locale: DocxLocale = 'zh',
): string {
  let prepared = rawHtml;
  if (paginated) {
    if (/<html\b[^>]*class=/i.test(prepared)) {
      prepared = prepared.replace(/<html\b([^>]*)class=["']([^"']*)["']/i, '<html$1class="$2 tk-docx-paginated"');
    } else if (/<html\b/i.test(prepared)) {
      prepared = prepared.replace(/<html\b/i, '<html class="tk-docx-paginated"');
    }
  }
  if (prepared.includes('</head>')) {
    return prepared.replace('</head>', `${IFRAME_BASE_CSS}</head>`);
  }
  const htmlClass = paginated ? ' class="tk-docx-paginated"' : '';
  const langAttr = locale === 'en' ? 'en' : 'zh-CN';
  return `<!DOCTYPE html><html lang="${langAttr}"${htmlClass}><head><meta charset="UTF-8">${IFRAME_BASE_CSS}</head><body>${prepared}</body></html>`;
}

/** 根据 stripNativeTitle 剥离或恢复原生 title（隐藏批注或宽屏侧栏开启时均应剥离）。 */
export function syncCommentTitles(doc: Document, stripNativeTitle: boolean): void {
  doc.querySelectorAll<HTMLElement>('span.comment-highlight, a.comment-marker').forEach((el) => {
    if (stripNativeTitle) {
      const existing = el.getAttribute('title');
      if (existing !== null) {
        el.setAttribute('data-tk-orig-title', existing);
        el.removeAttribute('title');
      }
    } else {
      const saved = el.getAttribute('data-tk-orig-title');
      if (saved !== null) {
        el.setAttribute('title', saved);
      }
    }
  });
}

/** 按正文（或分页容器）实际高度重算 iframe 高度，支持宽窄切换回流时增高或收缩。 */
export function syncIframeHeight(iframe: HTMLIFrameElement): void {
  const doc = iframe.contentDocument;
  if (!doc) return;
  try {
    const isPaginated = doc.documentElement?.classList.contains('tk-docx-paginated');
    const pageContainer = isPaginated
      ? doc.getElementById('pagination-container') ||
        doc.querySelector<HTMLElement>('.tk-docx-page-container')
      : null;
    const targetEl = pageContainer || doc.body;
    const rectHeight = targetEl?.getBoundingClientRect?.().height || 0;
    const scrollHeight = targetEl?.scrollHeight || 0;
    const measured = Math.max(rectHeight, scrollHeight);
    const nextHeight = Math.max(Math.ceil(measured) + IFRAME_HEIGHT_PADDING_PX, MIN_IFRAME_HEIGHT_PX);
    const currentHeight = Number.parseFloat(iframe.style.height || '0');
    if (Number.isFinite(currentHeight) && Math.abs(currentHeight - nextHeight) <= 1) return;
    iframe.style.height = `${nextHeight}px`;
  } catch {
    iframe.style.height = '760px';
  }
}

/** 滚动到分页模式下的指定页码（1-based）。 */
export function scrollToPageInDoc(
  iframe: HTMLIFrameElement,
  doc: Document,
  pageNumber: number,
): boolean {
  if (!Number.isFinite(pageNumber) || pageNumber < 1) return false;
  const pageEl = doc.querySelector<HTMLElement>(`[data-page-number="${Math.floor(pageNumber)}"]`);
  if (!pageEl) return false;
  scrollElementIntoHostView(iframe, pageEl);
  return true;
}

/** 查找最近的可垂直滚动宿主祖先容器。 */
export function findScrollableAncestor(el: HTMLElement): HTMLElement | null {
  let curr: HTMLElement | null = el.parentElement;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const style = window.getComputedStyle(curr);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      curr.scrollHeight > curr.clientHeight
    ) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return null;
}

/** 将 iframe 内部目标元素滚入宿主可视区（兼容外层 CSS zoom）。 */
export function scrollElementIntoHostView(iframe: HTMLIFrameElement, target: HTMLElement): void {
  const container = findScrollableAncestor(iframe);
  const targetRect = target.getBoundingClientRect();
  const iframeRect = iframe.getBoundingClientRect();

  // 估算外层 CSS zoom 缩放因子，优先基于布局宽比推算
  const layoutWidth = iframe.offsetWidth || iframeRect.width || 1;
  const scale = iframeRect.width > 0 ? iframeRect.width / layoutWidth : 1;
  const innerOffsetTop =
    targetRect.height > 0 || targetRect.top !== 0
      ? targetRect.top
      : target.offsetTop;

  if (container) {
    const containerRect = container.getBoundingClientRect();
    const relativeTop = (iframeRect.top - containerRect.top) + innerOffsetTop * scale;
    const nextScrollTop = Math.max(
      0,
      container.scrollTop + relativeTop - Math.max(container.clientHeight * 0.25, 48),
    );
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: nextScrollTop, behavior: 'smooth' });
    } else {
      container.scrollTop = nextScrollTop;
    }
    return;
  }

  target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
}

function getSearchRoot(doc: Document): ParentNode {
  if (doc.documentElement?.classList.contains('tk-docx-paginated')) {
    const pageContainer =
      doc.getElementById('pagination-container') ||
      doc.querySelector<HTMLElement>('.tk-docx-page-container');
    if (pageContainer && pageContainer.children.length > 0) {
      return pageContainer;
    }
  }
  return doc;
}

export function highlightCommentInDoc(
  iframe: HTMLIFrameElement,
  doc: Document,
  commentId: number,
): boolean {
  doc.querySelectorAll('.tk-docx-active-hit').forEach((n) => n.classList.remove('tk-docx-active-hit'));
  const searchRoot = getSearchRoot(doc);
  const targets = Array.from(
    searchRoot.querySelectorAll<HTMLElement>(`[data-comment-id="${commentId}"]`),
  );
  const resolvedTargets =
    targets.length > 0
      ? targets
      : Array.from(
          searchRoot.querySelectorAll<HTMLElement>(`a.comment-marker#comment-ref-${commentId}`),
        );
  if (resolvedTargets.length === 0) return false;
  resolvedTargets.forEach((el) => el.classList.add('tk-docx-active-hit'));
  scrollElementIntoHostView(iframe, resolvedTargets[0]);
  return true;
}

export function findTextInDoc(
  iframe: HTMLIFrameElement,
  doc: Document,
  needle: string,
): boolean {
  const q = needle.trim();
  if (!q || !doc.body) return false;
  doc.querySelectorAll('.tk-docx-active-hit').forEach((n) => n.classList.remove('tk-docx-active-hit'));
  const searchRoot = getSearchRoot(doc);
  const nodes = searchRoot.querySelectorAll<HTMLElement>(
    'p, td, th, h1, h2, h3, h4, h5, h6, span, ins, del, li',
  );
  let best: HTMLElement | null = null;
  for (const el of nodes) {
    const text = el.textContent || '';
    if (text.includes(q) && (!best || text.length < (best.textContent || '').length)) {
      best = el;
    }
  }
  if (!best) return false;
  best.classList.add('tk-docx-active-hit');
  scrollElementIntoHostView(iframe, best);
  return true;
}

/**
 * 按真实 Docxodus 双属性顺序定位锚点：
 *   1. `data-source-anchor-id === anchorId`
 *   2. `data-anchor === anchorId`
 *   3. `data-anchor === stripAnchorPrefix(anchorId)`
 * 避免在 CSS 选择器中直接拼接含冒号的 `p:body:<unid>`；未命中时可降级文本匹配。
 */
export function scrollToAnchorInDoc(
  iframe: HTMLIFrameElement,
  doc: Document,
  anchorId: string,
  fallbackText?: string,
): boolean {
  const normalized = (anchorId || '').trim();
  doc.querySelectorAll('.tk-docx-active-hit').forEach((n) => n.classList.remove('tk-docx-active-hit'));

  if (normalized) {
    const stripped = stripAnchorPrefix(normalized);
    const searchRoot = getSearchRoot(doc);
    const candidates = Array.from(
      searchRoot.querySelectorAll<HTMLElement>('[data-source-anchor-id], [data-anchor]'),
    );
    const hit =
      candidates.find((el) => el.getAttribute('data-source-anchor-id') === normalized) ??
      candidates.find((el) => el.getAttribute('data-anchor') === normalized) ??
      candidates.find((el) => el.getAttribute('data-anchor') === stripped);

    if (hit) {
      hit.classList.add('tk-docx-active-hit');
      scrollElementIntoHostView(iframe, hit);
      return true;
    }
  }

  if (fallbackText && fallbackText.trim()) {
    return findTextInDoc(iframe, doc, fallbackText);
  }
  return false;
}

/** 定位修订节点：优先按 `anchorId` 命中，其次在修订标签内匹配文本，最后降级全文检索。 */
export function highlightRevisionInDoc(
  iframe: HTMLIFrameElement,
  doc: Document,
  revision: Pick<DocxRevisionEntry, 'anchorId' | 'text'>,
): boolean {
  if (revision.anchorId && scrollToAnchorInDoc(iframe, doc, revision.anchorId)) {
    return true;
  }

  const q = (revision.text || '').trim();
  if (!q) return false;
  doc.querySelectorAll('.tk-docx-active-hit').forEach((n) => n.classList.remove('tk-docx-active-hit'));

  const searchRoot = getSearchRoot(doc);
  const revNodes = searchRoot.querySelectorAll<HTMLElement>('ins, del, .docx-ins, .docx-del');
  let best: HTMLElement | null = null;
  for (const el of revNodes) {
    const text = el.textContent || '';
    if (text.includes(q) && (!best || text.length < (best.textContent || '').length)) {
      best = el;
    }
  }
  if (best) {
    best.classList.add('tk-docx-active-hit');
    scrollElementIntoHostView(iframe, best);
    return true;
  }
  return findTextInDoc(iframe, doc, q);
}
