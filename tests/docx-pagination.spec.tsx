// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import {
  DocxPreview,
  paginateDocxDocument,
  rescalePaginatedPages,
  type DocxPreviewHandle,
} from '../src/docx';

function makeDoc(html: string): Document {
  const doc = document.implementation.createHTMLDocument('paginated');
  doc.open();
  doc.write(html);
  doc.close();
  return doc;
}

describe('/docx 真实版面分页引擎', () => {
  it('解析 docxodus #pagination-staging 双节竖横混排并挂载页眉页脚与幂等重排', () => {
    const html = `<!DOCTYPE html><html><head></head><body>
      <div id="pagination-staging" class="page-staging">
        <div id="pagination-hf-registry" style="display:none">
          <div data-section="0" data-hf-type="header-first"><p>首页专属页眉</p></div>
          <div data-section="0" data-hf-type="header-default"><p>默认页眉</p></div>
          <div data-section="1" data-hf-type="header-default"><p>横排附表页眉</p></div>
        </div>
        <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="54" data-margin-right="54" data-margin-bottom="54" data-margin-left="54">
          <p>第一页段落</p>
          <div class="page-break"></div>
          <p>第二页段落</p>
        </div>
        <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
          <p>横向附表页</p>
        </div>
      </div>
      <div id="pagination-container" class="page-container"></div>
    </body></html>`;

    const doc = makeDoc(html);
    const res = paginateDocxDocument(doc, { viewportWidthPx: 640 });
    expect(res.totalPages).toBe(3);
    expect(res.pages.map((p) => p.orientation)).toEqual(['portrait', 'portrait', 'landscape']);
    expect(res.pages[0].element.querySelector('.page-header')?.textContent).toContain('首页专属页眉');
    expect(res.pages[1].element.querySelector('.page-header')?.textContent).toContain('默认页眉');
    expect(res.pages[2].element.querySelector('.page-header')?.textContent).toContain('横排附表页眉');
    expect(res.pages[2].element.querySelector('.page-number')?.textContent).toContain('第 3 / 3 页');

    // 验证横排纸张（~1123px）在 640px 视口下被等比缩放且外层槽宽度贴合可用宽度
    const landscapeSlot = doc.querySelector<HTMLElement>('[data-page-slot="3"]')!;
    expect(Number.parseInt(landscapeSlot.style.width, 10)).toBeLessThanOrEqual(610);

    // 幂等重复调用不产生重复页
    const res2 = paginateDocxDocument(doc, { viewportWidthPx: 900 });
    expect(res2.totalPages).toBe(3);
    expect(doc.querySelectorAll('.page-box')).toHaveLength(3);

    rescalePaginatedPages(doc, 1200);
    expect(doc.querySelector<HTMLElement>('[data-page-number="3"]')?.style.transform).toBe('none');
  });

  it('超长表格跨页拆分并在续页复制表头', () => {
    const rows = Array.from({ length: 40 }, (_, i) => `<tr><td>第 ${i + 1} 项明细</td><td>说明内容</td></tr>`).join('');
    const html = `<!DOCTYPE html><html><head></head><body>
      <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-content-height="220">
        <table><thead><tr><th>项目</th><th>说明</th></tr></thead><tbody>${rows}</tbody></table>
      </div>
    </body></html>`;

    const doc = makeDoc(html);
    const res = paginateDocxDocument(doc, { viewportWidthPx: 900 });
    expect(res.totalPages).toBeGreaterThanOrEqual(2);
    for (const page of res.pages) {
      expect(page.element.querySelector('thead')?.textContent).toContain('项目');
    }
  });

  it('DocxPreview 分页切换渲染真实纸张盒、页码指示器并支持翻页与 scrollToPage', () => {
    const onNumPagesChange = vi.fn();
    const ref = React.createRef<DocxPreviewHandle>();
    const html = `<!DOCTYPE html><html><head></head><body>
      <div data-section-index="0" data-page-width="595.3" data-page-height="841.9"><p>竖排页</p></div>
      <div data-section-index="1" data-page-width="841.9" data-page-height="595.3"><p>横排页</p></div>
    </body></html>`;

    render(
      <DocxPreview
        ref={ref}
        html={html}
        defaultPaginated
        onNumPagesChange={onNumPagesChange}
      />,
    );

    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const srcDoc = iframe.getAttribute('srcdoc') || '';
    expect(srcDoc).toContain('tk-docx-paginated');
    const doc = makeDoc(srcDoc);
    Object.defineProperty(iframe, 'contentDocument', { configurable: true, get: () => doc });
    Object.defineProperty(iframe, 'clientWidth', { configurable: true, get: () => 820 });
    fireEvent.load(iframe);

    expect(doc.querySelectorAll('.page-box')).toHaveLength(2);
    expect(screen.getByTestId('docx-page-indicator')).toHaveTextContent('第 1 / 2 页');
    expect(onNumPagesChange).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByTestId('docx-next-page-btn'));
    expect(screen.getByTestId('docx-page-indicator')).toHaveTextContent('第 2 / 2 页');

    let jumped = false;
    act(() => {
      jumped = Boolean(ref.current?.scrollToPage(1));
    });
    expect(jumped).toBe(true);
    expect(screen.getByTestId('docx-page-indicator')).toHaveTextContent('第 1 / 2 页');
    expect(ref.current?.scrollToPage(99)).toBe(false);

    // 切回连续阅读后回调 onNumPagesChange(null)
    fireEvent.click(screen.getByTestId('docx-toggle-pagination'));
    fireEvent.load(iframe);
    expect(onNumPagesChange).toHaveBeenLastCalledWith(null);
  });

  it('500 行长表跨页分页批量测量完整保留全部行与复制表头', () => {
    const rows = Array.from(
      { length: 500 },
      (_, i) => `<tr><td>${i + 1}</td><td>第 ${i + 1} 项证据</td></tr>`,
    ).join('');
    const html = `<!DOCTYPE html><html><head></head><body>
      <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-content-height="320">
        <table><thead><tr><th>序号</th><th>名称</th></tr></thead><tbody>${rows}</tbody></table>
      </div>
    </body></html>`;

    const doc = makeDoc(html);
    const res = paginateDocxDocument(doc, { viewportWidthPx: 900 });
    expect(res.totalPages).toBeGreaterThan(1);
    let totalRows = 0;
    for (const page of res.pages) {
      expect(page.element.querySelector('thead')?.textContent).toContain('序号');
      totalRows += page.element.querySelectorAll('tbody tr').length;
    }
    expect(totalRows).toBe(500);
  });
});
