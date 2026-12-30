// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { htmlToMarkdown, projectDocxHtmlToMarkdown } from '../src/convert';
import { DocxMarkdownProjection } from '../src/markdown';

describe('/convert 合并表头/嵌套表修复与 Docx Markdown 投影', () => {
  it('htmlToMarkdown 正确展开 colspan 合并表头并排除嵌套表', () => {
    const html = [
      '<table>',
      '<thead><tr><th colspan="2">合并表头</th><th>备注</th></tr></thead>',
      '<tbody>',
      '<tr><td>甲<table><tr><td>内层1</td><td>内层2</td></tr></table></td><td>乙</td><td>丙</td></tr>',
      '</tbody>',
      '</table>',
    ].join('');

    const md = htmlToMarkdown(html);
    expect(md).toContain('| 合并表头 |  | 备注 |');
    expect(md).toContain('| --- | --- | --- |');
    // 只有外层 2 行 + 1 分隔行，嵌套表不会单独作为额外行拍平进外层
    const lines = md.trim().split('\n').filter((l) => l.startsWith('|'));
    expect(lines).toHaveLength(3);
  });

  it('projectDocxHtmlToMarkdown 提取复杂表与样式对齐，并安全降级异常输入', () => {
    expect(projectDocxHtmlToMarkdown('')).toEqual({ markdown: '', tables: {} });

    const docxHtml = [
      '<html><head><style>',
      '.title-c { text-align: center; }',
      '.cell-bg { background-color: #f1f5f9; color: #1e3a8a; font-weight: 700; }',
      '</style></head><body>',
      '<p class="title-c">民事起诉状</p>',
      '<table><tbody><tr><td colspan="2" class="cell-bg">诉讼主体</td></tr><tr><td>原告</td><td>张三</td></tr></tbody></table>',
      '<table><tbody><tr><td>序号</td><td>名称</td></tr><tr><td>1</td><td>合同</td></tr></tbody></table>',
      '</body></html>',
    ].join('');

    const result = projectDocxHtmlToMarkdown(docxHtml);
    expect(result.markdown).toContain('<align-block dir="center">');
    expect(result.markdown).toContain('民事起诉状');
    expect(result.markdown).toContain('<docx-table id="t0">table</docx-table>');
    expect(result.markdown).toContain('| 序号 | 名称 |');
    expect(result.tables.t0?.rows[0]?.cells[0]).toMatchObject({
      colSpan: 2,
      bg: '#f1f5f9',
      color: '#1e3a8a',
      bold: true,
    });
  });

  it('DocxMarkdownProjection 渲染合并单元格与嵌套表', () => {
    const html = [
      '<html><head></head><body>',
      '<table><tbody>',
      '<tr><th colspan="2">证据总表</th></tr>',
      '<tr><td rowspan="2">第一组</td><td><table><tr><td>子表项</td></tr></table></td></tr>',
      '<tr><td>补充材料</td></tr>',
      '</tbody></table>',
      '</body></html>',
    ].join('');

    render(<DocxMarkdownProjection html={html} testId="proj" />);
    const root = screen.getByTestId('proj');
    expect(root).toHaveTextContent('证据总表');
    expect(root).toHaveTextContent('子表项');
    expect(root.querySelector('th[colspan="2"]')).toBeInTheDocument();
    expect(root.querySelector('td[rowspan="2"]')).toBeInTheDocument();
    expect(root.querySelector('table.tk-docx-rich-table-nested')).toBeInTheDocument();
  });

  it('居中与右对齐紧邻时分别保持 align-block 方向，且默认空态使用去技术化文案', () => {
    const html = [
      '<html><head><style>.c { text-align: center; } .r { text-align: right; }</style></head><body>',
      '<p class="c">合同标题</p>',
      '<p class="r">合同编号：HT-2026-001</p>',
      '</body></html>',
    ].join('');
    const result = projectDocxHtmlToMarkdown(html);
    expect(result.markdown).toMatch(
      /<align-block dir="center">[\s\S]*合同标题[\s\S]*<\/align-block>[\s\S]*<align-block dir="right">[\s\S]*合同编号：HT-2026-001[\s\S]*<\/align-block>/,
    );

    render(<DocxMarkdownProjection html="" testId="proj-empty" />);
    expect(screen.getByTestId('proj-empty')).toHaveTextContent('暂无可展示的正文内容');
  });
});
