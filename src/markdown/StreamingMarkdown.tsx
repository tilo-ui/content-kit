/**
 * StreamingMarkdown — 增量/流式 Markdown 渲染容器
 *
 * 与 MarkdownContent 共用同一套 remarkPlugins / components / preprocess / 主题，
 * 默认开启 `incompleteMarkdown='complete'` 以补全尾部未闭合语法。
 * `isStreaming` 保留兼容但标记 @deprecated，新调用方使用 `hasNextChunk`。
 *
 * tail 可替换为任意 ReactNode 或传 false 关闭；enableAnimation 仅对加载态末块生效，
 * 并遵循 `prefers-reduced-motion`。
 */
import * as React from 'react';
import { MarkdownContent, type MarkdownContentProps } from './MarkdownContent';
import { useStreaming, type StreamingSmoothOptions } from './useStreaming';

const DEFAULT_SMOOTH_OPTIONS: Required<StreamingSmoothOptions> = {
  drainMs: 150,
  maxCharIntervalMs: 6,
};

export interface StreamingMarkdownProps extends MarkdownContentProps {
  /** @deprecated 0.6.6 起请用 `hasNextChunk`。 */
  isStreaming?: boolean;
  /** 尾部标记；默认 `▍`，传 false 关闭。 */
  tail?: React.ReactNode | false;
  /** 是否为加载态末块启用轻量动画；默认 false。 */
  enableAnimation?: boolean;
  /**
   * 自适应平滑打字机队列（默认 false，与传入 content 同步渲染）。
   * 传 `true` 使用默认 `{ drainMs: 150, maxCharIntervalMs: 6 }`；
   * 传对象可自定义节奏。挂载时若 `hasNextChunk` 已为 `false`，直接展示全文不触发回放。
   */
  smooth?: boolean | StreamingSmoothOptions;
}

export function StreamingMarkdown({
  isStreaming,
  hasNextChunk,
  tail,
  enableAnimation = false,
  incompleteMarkdown = 'complete',
  smooth = false,
  content,
  ...rest
}: StreamingMarkdownProps) {
  const effectiveHasNextChunk = hasNextChunk ?? (isStreaming !== undefined ? isStreaming : true);
  const everStreamedRef = React.useRef(effectiveHasNextChunk);
  if (effectiveHasNextChunk) {
    everStreamedRef.current = true;
  }

  const smoothConfig = smooth === true ? DEFAULT_SMOOTH_OPTIONS : smooth || null;
  const smoothActive = Boolean(smoothConfig) && everStreamedRef.current;
  const smoothed = useStreaming(content, {
    enabled: smoothActive,
    drainMs: smoothConfig?.drainMs ?? DEFAULT_SMOOTH_OPTIONS.drainMs,
    maxCharIntervalMs: smoothConfig?.maxCharIntervalMs ?? DEFAULT_SMOOTH_OPTIONS.maxCharIntervalMs,
    initialDisplayed: effectiveHasNextChunk ? 'empty' : 'source',
  });

  const renderedContent = smoothActive ? smoothed.displayed : content;
  const isDraining = smoothActive && smoothed.isPending;
  const visualStreaming = effectiveHasNextChunk || isDraining;

  return (
    <div
      data-streaming={visualStreaming ? true : undefined}
      data-tk-streaming={visualStreaming ? 'loading' : undefined}
      className={enableAnimation ? 'tk-stream tk-stream--animated' : 'tk-stream'}
    >
      <MarkdownContent
        {...rest}
        content={renderedContent}
        hasNextChunk={visualStreaming}
        incompleteMarkdown={incompleteMarkdown}
      />
      {visualStreaming && tail !== false ? (
        <span
          aria-hidden={tail === undefined ? true : undefined}
          data-testid="streaming-cursor"
          className={tail === undefined ? 'tk-cursor' : 'tk-cursor tk-cursor--custom'}
        >
          {tail === undefined ? '▍' : tail}
        </span>
      ) : null}
    </div>
  );
}

export default StreamingMarkdown;
