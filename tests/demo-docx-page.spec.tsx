// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import DocxPage from '../demo/src/pages/DocxPage';

describe('Demo DocxPage', () => {
  it('三个场景 Tab（审阅预览 / 修订对比 / 审查报告联动）均可正常渲染与交互', () => {
    render(<DocxPage />);

    // 默认在「审阅预览」Tab（jsdom 默认宽度 0 走窄屏抽屉入口）
    expect(screen.getByTestId('docx-preview')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('docx-expand-comments-btn'));
    expect(screen.getByTestId('docx-panel-tab-comments')).toBeInTheDocument();
    expect(screen.getByTestId('docx-panel-tab-revisions')).toBeInTheDocument();

    // 切换分页视图并验证双页纸张盒与页码指示器
    fireEvent.click(screen.getByTestId('docx-toggle-pagination'));
    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = document.implementation.createHTMLDocument('demo-paged');
    doc.open();
    doc.write(iframe.getAttribute('srcdoc') || '');
    doc.close();
    Object.defineProperty(iframe, 'contentDocument', { configurable: true, get: () => doc });
    fireEvent.load(iframe);
    expect(doc.querySelectorAll('.page-box')).toHaveLength(2);
    expect(screen.getByTestId('docx-page-indicator')).toHaveTextContent('第 1 / 2 页');

    // 切到「修订对比」Tab 并切换「无差异样例」
    fireEvent.click(screen.getByRole('tab', { name: '修订对比' }));
    expect(screen.getByTestId('docx-compare-changes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: '无差异样例' }));
    expect(screen.getByTestId('docx-compare-no-diff')).toBeInTheDocument();

    // 切到「审查报告联动」Tab
    fireEvent.click(screen.getByRole('tab', { name: '审查报告联动' }));
    expect(screen.getByTestId('docx-report-preview')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '定位第一条' })).toBeInTheDocument();
  });

  it('英文版（locale="en"）渲染完整英文界面与三套英文样例', () => {
    render(<DocxPage locale="en" />);

    // 语言切换链接指向中文版 #/docx，且页头/TryBox 为英文
    const zhLink = screen.getByRole('link', { name: '中文' });
    expect(zhLink).toHaveAttribute('href', '#/docx');
    const enLink = screen.getByRole('link', { name: 'English' });
    expect(enLink).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('heading', { name: 'Word Review & Compare' })).toBeInTheDocument();
    expect(screen.getByText('Try these')).toBeInTheDocument();

    // 审阅预览抽屉展开后 Tab 与筛选器为英文
    fireEvent.click(screen.getByTestId('docx-expand-comments-btn'));
    expect(screen.getByTestId('docx-panel-tab-comments')).toHaveTextContent('Comments (3)');
    expect(screen.getByTestId('docx-panel-tab-revisions')).toHaveTextContent('Revisions (5)');
    fireEvent.click(screen.getByTestId('docx-panel-tab-revisions'));
    expect(screen.getByTestId('docx-revision-author-filter')).toHaveTextContent('All reviewers');
    expect(screen.getByTestId('docx-revision-select-all')).toHaveTextContent('Select all');

    // 切换分页视图并验证双页纸张盒与英文页码
    fireEvent.click(screen.getByTestId('docx-toggle-pagination'));
    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = document.implementation.createHTMLDocument('demo-paged-en');
    doc.open();
    doc.write(iframe.getAttribute('srcdoc') || '');
    doc.close();
    Object.defineProperty(iframe, 'contentDocument', { configurable: true, get: () => doc });
    fireEvent.load(iframe);
    expect(doc.querySelectorAll('.page-box')).toHaveLength(2);
    expect(screen.getByTestId('docx-page-indicator')).toHaveTextContent('Page 1 / 2');
    const pageNumbers = Array.from(doc.querySelectorAll('.page-number')).map((el) => el.textContent);
    expect(pageNumbers).toEqual(['Page 1 / 2', 'Page 2 / 2']);

    // 切到 Revision Compare 并验证英文徽章、按钮与 No Diff
    fireEvent.click(screen.getByRole('tab', { name: 'Revision Compare' }));
    const changesPanel = screen.getByTestId('docx-compare-changes');
    expect(changesPanel).toHaveTextContent('Revision Comparison (3)');
    expect(changesPanel).toHaveTextContent('Modified');
    expect(changesPanel).toHaveTextContent('Inserted');
    expect(changesPanel).toHaveTextContent('Deleted');
    expect(changesPanel).toHaveTextContent('Accept');
    expect(changesPanel).toHaveTextContent('Reject');
    fireEvent.click(screen.getByRole('tab', { name: 'No Diff' }));
    expect(screen.getByTestId('docx-compare-no-diff')).toHaveTextContent(
      'Both documents are identical; no revisions detected',
    );

    // 切到 Report Link 并验证英文定位按钮
    fireEvent.click(screen.getByRole('tab', { name: 'Report Link' }));
    expect(screen.getByTestId('docx-report-preview')).toBeInTheDocument();
    const locateBtn = screen.getByRole('button', { name: 'Locate Section 1' });
    expect(locateBtn).toHaveAttribute('title', 'Locate in document: "20 business days"');
  });
});
