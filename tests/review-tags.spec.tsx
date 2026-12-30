// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  createReviewTagComponents,
  MarkdownContent,
  REVIEW_CUSTOM_TAGS,
} from '../src/markdown';

describe('/markdown 审阅报告标签 Preset', () => {
  it('渲染 risk-chip / change-chip / anchor-jump 并联动点击定位', () => {
    const onJumpAnchor = vi.fn();
    const md = [
      '<risk-chip level="high">高风险</risk-chip>',
      '<change-chip type="replace">修改</change-chip>',
      '<anchor-jump needle="违约金" anchor-id="p:body:abc">查看条款</anchor-jump>',
    ].join(' ');

    render(
      <MarkdownContent
        content={md}
        customTags={[...REVIEW_CUSTOM_TAGS]}
        customTagComponents={createReviewTagComponents({ onJumpAnchor, jumpTitlePrefix: '跳转' })}
        paragraphTag="div"
      />,
    );

    const risk = screen.getByText('高风险');
    expect(risk).toHaveAttribute('data-risk-level', 'high');
    expect(risk).toHaveClass('tk-review-risk-high');

    const change = screen.getByText('修改');
    expect(change).toHaveAttribute('data-change-type', 'replace');
    expect(change).toHaveClass('tk-review-change-replace');

    const btn = screen.getByRole('button', { name: '查看条款' });
    expect(btn).toHaveAttribute('title', '跳转「违约金」');
    fireEvent.click(btn);
    expect(onJumpAnchor).toHaveBeenCalledWith('违约金', 'p:body:abc');
  });

  it('非法属性安全回落默认样式且未传 onJumpAnchor 点击无异常', () => {
    const md = [
      '<risk-chip level="unknown">未知级别</risk-chip>',
      '<change-chip type="invalid">未知变更</change-chip>',
      '<anchor-jump needle="第一条">定位</anchor-jump>',
    ].join(' ');

    render(
      <MarkdownContent
        content={md}
        customTags={[...REVIEW_CUSTOM_TAGS]}
        customTagComponents={createReviewTagComponents()}
        paragraphTag="div"
      />,
    );

    expect(screen.getByText('未知级别')).toHaveAttribute('data-risk-level', 'low');
    expect(screen.getByText('未知变更')).toHaveAttribute('data-change-type', 'insert');
    expect(() => fireEvent.click(screen.getByRole('button', { name: '定位' }))).not.toThrow();
  });
});
