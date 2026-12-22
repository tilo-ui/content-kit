// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import * as React from 'react';
import {
  MarkdownContent,
  StreamingMarkdown,
  defaultUrlTransform,
  useMarkdownStream,
  useStreaming,
} from '../src/markdown';

describe('批次 1 — 渲染层接口', () => {
  it('complete 模式补全尾部粗体并渲染为 strong', () => {
    const { container } = render(<StreamingMarkdown content="这是**加粗" />);
    expect(screen.getByText('加粗').tagName).toBe('STRONG');
    expect(container.textContent).not.toContain('**');
  });

  it('未闭合链接后接段落时保留后续正文', () => {
    const { container } = render(
      <StreamingMarkdown content={'见[法条](https://exa\n\n后续段落'} />
    );
    expect(container.textContent).toContain('见法条');
    expect(container.textContent).toContain('后续段落');
    expect(container.textContent).not.toContain('](');
  });

  it('hasNextChunk=false 时与静态渲染 innerHTML 一致且无流式属性', () => {
    const src = '这是**加粗';
    const { container: staticBox } = render(<MarkdownContent content={src} />);
    const { container: streamBox } = render(
      <StreamingMarkdown content={src} hasNextChunk={false} />
    );
    expect(streamBox.querySelector('.tk-content')?.innerHTML).toBe(
      staticBox.querySelector('.tk-content')?.innerHTML
    );
    expect(streamBox.querySelector('[data-tk-incomplete]')).toBeNull();
    expect(streamBox.querySelector('[data-tk-streaming]')).toBeNull();
  });

  it('placeholder 模式给未闭合节点打标并分派骨架组件', () => {
    const Skeleton = ({ children }: { children?: React.ReactNode }) => (
      <em data-testid="bold-skeleton">{children}</em>
    );
    const { container } = render(
      <MarkdownContent
        content="**加粗"
        incompleteMarkdown="placeholder"
        incompleteMarkdownComponentMap={{ bold: Skeleton }}
      />
    );
    const marker = container.querySelector('[data-tk-incomplete="bold"]');
    expect(marker).toBeInTheDocument();
    expect(marker).toHaveAttribute('data-tk-marker', '**');
    expect(screen.getByTestId('bold-skeleton')).toHaveTextContent('加粗');
  });

  it('合法跨行引用块在 complete 与 placeholder 模式均正确渲染', () => {
    const { container: completeBox } = render(<StreamingMarkdown content={'> **a\n> b**'} />);
    expect(completeBox.querySelector('blockquote strong')).toHaveTextContent('a b');
    expect(completeBox.textContent).not.toContain('**');

    const { container } = render(
      <MarkdownContent content={'> **a\n> b**'} incompleteMarkdown="placeholder" />
    );
    expect(container.querySelector('[data-tk-incomplete]')).toBeNull();
    expect(container.querySelector('strong')).toHaveTextContent('a b');
  });

  it('paragraphTag / openLinksInNewTab 改写渲染结构', () => {
    const { container } = render(
      <MarkdownContent content={'段落\n\n[条款](https://example.com)'} paragraphTag="div" openLinksInNewTab={false} />
    );
    const root = container.querySelector('.tk-content') as HTMLElement;
    expect(root.querySelector('p')).toBeNull();
    expect(root.querySelector('div')?.textContent).toBe('段落');
    expect(root.querySelector('a')?.getAttribute('target')).toBeNull();
  });

  it('useMarkdownStream 下发 streamStatus 与 componentsProps', () => {
    const Probe = ({ children }: { children?: React.ReactNode }) => {
      const { streamStatus, componentsProps } = useMarkdownStream();
      return (
        <p data-status={streamStatus} data-tag={String(componentsProps.tag ?? '')}>
          {children}
        </p>
      );
    };
    const { container, rerender } = render(
      <MarkdownContent
        content="状态"
        hasNextChunk
        incompleteMarkdown="complete"
        componentsProps={{ tag: 'law' }}
        components={{ p: Probe }}
      />
    );
    const p = container.querySelector('p') as HTMLElement;
    expect(p.dataset.status).toBe('loading');
    expect(p.dataset.tag).toBe('law');

    // 纯静态用法（incompleteMarkdown='off'）不再误报 loading
    rerender(
      <MarkdownContent
        content="状态"
        hasNextChunk
        components={{ p: Probe }}
      />
    );
    expect((container.querySelector('p') as HTMLElement).dataset.status).toBe('done');
  });
});

describe('批次 3 — tail / 动画 / useStreaming', () => {
  it('默认光标保留既有 testid，自定义 tail 与 tail=false 生效', () => {
    const { rerender } = render(<StreamingMarkdown content="A" />);
    expect(screen.getByTestId('streaming-cursor')).toHaveTextContent('▍');

    rerender(<StreamingMarkdown content="A" tail={<b>TAIL</b>} />);
    expect(screen.getByTestId('streaming-cursor')).toHaveTextContent('TAIL');

    rerender(<StreamingMarkdown content="A" tail={false} />);
    expect(screen.queryByTestId('streaming-cursor')).toBeNull();
  });

  it('enableAnimation 只在 loading 态挂类名与 data-tk-streaming', () => {
    const { container, rerender } = render(<StreamingMarkdown content="A" enableAnimation />);
    expect(container.firstElementChild).toHaveClass('tk-stream--animated');
    expect(container.firstElementChild).toHaveAttribute('data-tk-streaming', 'loading');

    rerender(<StreamingMarkdown content="A" enableAnimation hasNextChunk={false} />);
    expect(container.firstElementChild).not.toHaveAttribute('data-tk-streaming');
  });

  it('useStreaming 在 enabled=false 时同步展示全文', () => {
    const { result } = renderHook(() => useStreaming('完整文本', { enabled: false }));
    expect(result.current.displayed).toBe('完整文本');
    expect(result.current.isPending).toBe(false);
  });

  it('useStreaming 按节奏输出并可 flush', () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useStreaming('甲乙丙', { intervalMs: 10 }));
      expect(result.current.displayed).toBe('');
      act(() => vi.advanceTimersByTime(10));
      expect(result.current.displayed).toBe('甲');
      act(() => result.current.flush());
      expect(result.current.displayed).toBe('甲乙丙');
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('useStreaming 按句子边界推进', () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() =>
        useStreaming('第一句。第二句。', { unit: 'sentence', intervalMs: 10 })
      );
      act(() => vi.advanceTimersByTime(10));
      expect(result.current.displayed).toBe('第一句。');
      act(() => vi.advanceTimersByTime(10));
      expect(result.current.displayed).toBe('第一句。第二句。');
    } finally {
      vi.useRealTimers();
    }
  });

  it('useStreaming 连续追加时持续推进，不被 source 变化重置', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(
        ({ text }: { text: string }) => useStreaming(text, { intervalMs: 16 }),
        { initialProps: { text: '' } }
      );
      let text = '';
      for (let i = 0; i < 10; i += 1) {
        text += 'a';
        act(() => {
          rerender({ text });
          vi.advanceTimersByTime(10);
        });
      }
      expect(result.current.displayed.length).toBeGreaterThan(0);
      act(() => vi.advanceTimersByTime(300));
      expect(result.current.displayed).toBe(text);
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('urlTransform — 自定义协议透传与安全兜底', () => {
  it('默认过滤 cite:// 与 javascript: 危险协议', () => {
    const md = '[引用](cite://doc-1) [危险](javascript:alert(1))';
    const { container } = render(<MarkdownContent content={md} />);
    const links = Array.from(container.querySelectorAll('a'));
    const citeLink = links.find((a) => a.textContent === '引用');
    const dangerLink = links.find((a) => a.textContent === '危险');
    expect(citeLink?.getAttribute('href') ?? '').not.toContain('cite://');
    expect(dangerLink?.getAttribute('href') ?? '').not.toContain('javascript:');
  });

  it('自定义 urlTransform 放行 cite://，同时沿用 defaultUrlTransform 拦截 javascript:', () => {
    const md = '[引用](cite://doc-1) [危险](javascript:alert(1))';
    const transform = (url: string) =>
      url.startsWith('cite://') ? url : defaultUrlTransform(url);

    const { container: staticBox } = render(
      <MarkdownContent content={md} urlTransform={transform} />
    );
    const staticLinks = Array.from(staticBox.querySelectorAll('a'));
    expect(staticLinks.find((a) => a.textContent === '引用')).toHaveAttribute(
      'href',
      'cite://doc-1'
    );
    expect(staticLinks.find((a) => a.textContent === '危险')?.getAttribute('href') ?? '').not.toContain(
      'javascript:'
    );

    const { container: streamBox } = render(
      <StreamingMarkdown content={md} hasNextChunk={false} urlTransform={transform} />
    );
    const streamLinks = Array.from(streamBox.querySelectorAll('a'));
    expect(streamLinks.find((a) => a.textContent === '引用')).toHaveAttribute(
      'href',
      'cite://doc-1'
    );
    expect(streamLinks.find((a) => a.textContent === '危险')?.getAttribute('href') ?? '').not.toContain(
      'javascript:'
    );
  });
});

describe('smooth — 自适应平滑排空与代理对安全', () => {
  it('低积压按 maxCharIntervalMs 逐字推进', () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() =>
        useStreaming('甲乙丙', { drainMs: 150, maxCharIntervalMs: 6 })
      );
      expect(result.current.displayed).toBe('');
      act(() => vi.advanceTimersByTime(6));
      expect(result.current.displayed).toBe('甲');
      act(() => vi.advanceTimersByTime(6));
      expect(result.current.displayed).toBe('甲乙');
      act(() => vi.advanceTimersByTime(6));
      expect(result.current.displayed).toBe('甲乙丙');
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('高积压自动多字步进，在约 150ms–180ms 内排空', () => {
    vi.useFakeTimers();
    try {
      const source = '测'.repeat(120);
      const { result } = renderHook(() =>
        useStreaming(source, { drainMs: 150, maxCharIntervalMs: 6 })
      );
      act(() => vi.advanceTimersByTime(6));
      expect(result.current.displayed.length).toBeGreaterThan(1);
      act(() => vi.advanceTimersByTime(174));
      expect(result.current.displayed).toBe(source);
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('含 Emoji 代理对逐拍推进不会产生孤立代理码元', () => {
    vi.useFakeTimers();
    try {
      const source = '法⚖️律🚀文书';
      const hasLoneSurrogate = (text: string) => {
        for (let i = 0; i < text.length; i += 1) {
          const code = text.charCodeAt(i);
          if (code >= 0xd800 && code <= 0xdbff) {
            const next = text.charCodeAt(i + 1);
            if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
            i += 1;
          } else if (code >= 0xdc00 && code <= 0xdfff) {
            return true;
          }
        }
        return false;
      };

      const { result } = renderHook(() =>
        useStreaming(source, { drainMs: 150, maxCharIntervalMs: 6 })
      );
      for (let i = 0; i < 12; i += 1) {
        act(() => vi.advanceTimersByTime(6));
        expect(hasLoneSurrogate(result.current.displayed)).toBe(false);
      }
      expect(result.current.displayed).toBe(source);
    } finally {
      vi.useRealTimers();
    }
  });

  it('initialDisplayed="source" 挂载即展示全文且不进入 pending', () => {
    const { result } = renderHook(() =>
      useStreaming('历史完整正文', {
        drainMs: 150,
        maxCharIntervalMs: 6,
        initialDisplayed: 'source',
      })
    );
    expect(result.current.displayed).toBe('历史完整正文');
    expect(result.current.isPending).toBe(false);
  });

  it('StreamingMarkdown 初始静态态（hasNextChunk=false）配合 smooth 直接展示全文', () => {
    const { container } = render(
      <StreamingMarkdown content="历史静态正文" hasNextChunk={false} smooth />
    );
    expect(container.querySelector('.tk-content')?.textContent).toBe('历史静态正文');
    expect(screen.queryByTestId('streaming-cursor')).toBeNull();
    expect(container.firstElementChild).not.toHaveAttribute('data-tk-streaming');
  });

  it('StreamingMarkdown 流式推进与收尾期间持续排空，完成后收敛为静态终态', () => {
    vi.useFakeTimers();
    try {
      const fullText = '流式平滑排空'.repeat(8);
      const { container, rerender } = render(
        <StreamingMarkdown
          content=""
          hasNextChunk
          smooth={{ drainMs: 150, maxCharIntervalMs: 6 }}
        />
      );

      rerender(
        <StreamingMarkdown
          content={fullText}
          hasNextChunk={false}
          smooth={{ drainMs: 150, maxCharIntervalMs: 6 }}
        />
      );

      // 刚结束流式传输时仍在平滑排空，保持流式标记与光标
      expect(container.querySelector('.tk-content')?.textContent).toBe('');
      expect(container.firstElementChild).toHaveAttribute('data-tk-streaming', 'loading');
      expect(screen.getByTestId('streaming-cursor')).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(18));
      const midText = container.querySelector('.tk-content')?.textContent ?? '';
      expect(midText.length).toBeGreaterThan(0);
      expect(midText.length).toBeLessThan(fullText.length);

      act(() => vi.advanceTimersByTime(220));
      expect(container.querySelector('.tk-content')?.textContent).toBe(fullText);
      expect(container.firstElementChild).not.toHaveAttribute('data-tk-streaming');
      expect(screen.queryByTestId('streaming-cursor')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
