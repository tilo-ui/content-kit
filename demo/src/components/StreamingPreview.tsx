/**
 * StreamingPreview — 流式 / 静态分屏对照 + 渲染指标读数（中英双语）
 */
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  MarkdownContent,
  StreamingMarkdown,
  defaultUrlTransform,
  type CustomTagComponents,
  type IncompleteMarkdownComponentMap,
  type IncompleteMarkdownMode,
  type MarkdownContentProps,
  type MarkdownMetrics,
  type UrlTransform,
} from '@tilo-ui/content-kit/markdown';
import { useLocale } from '../i18n';
import { SplitPanes } from './SplitPanes';

const DEMO_CITATIONS_ZH: Record<string, { title: string; detail: string }> = {
  'cite://smooth-drain': {
    title: 'smooth 自适应排空',
    detail:
      '低积压时按 maxCharIntervalMs（默认 6ms）逐字释放；大块文本到达时按 drainMs（默认 150ms）自动提速追赶，且避免劈裂 Emoji 代理对。',
  },
  'cite://url-transform': {
    title: 'urlTransform 协议透传',
    detail:
      '通过 urlTransform 放行 cite:// 等自定义协议，未匹配的危险协议（如 javascript:）继续由 defaultUrlTransform 过滤。',
  },
};

const DEMO_CITATIONS_EN: Record<string, { title: string; detail: string }> = {
  'cite://smooth-drain': {
    title: 'Adaptive smooth drain',
    detail:
      'Releases text at maxCharIntervalMs (default 6ms) when idle, accelerates on bursts to drain within drainMs (default 150ms), and never splits UTF-16 surrogate pairs.',
  },
  'cite://url-transform': {
    title: 'urlTransform passthrough',
    detail:
      'Allows custom protocols such as cite:// while delegating all other URLs (including dangerous schemes like javascript:) to defaultUrlTransform.',
  },
};

const demoUrlTransform: UrlTransform = (url) =>
  url.startsWith('cite://') ? url : defaultUrlTransform(url);

export interface StreamingPreviewProps {
  text: string;
  fullText: string;
  hasNextChunk: boolean;
  animate: boolean;
  dark: boolean;
  style?: CSSProperties;
  customTags?: string[];
  customTagComponents?: CustomTagComponents;
  incompleteMarkdown?: IncompleteMarkdownMode;
  incompleteMarkdownComponentMap?: IncompleteMarkdownComponentMap;
  disableDefaultStyles?: boolean;
  smooth?: boolean;
}

export function StreamingPreview({
  text,
  fullText,
  hasNextChunk,
  animate,
  dark,
  style,
  customTags,
  customTagComponents,
  incompleteMarkdown = 'complete',
  incompleteMarkdownComponentMap,
  disableDefaultStyles,
  smooth = true,
}: StreamingPreviewProps) {
  const isEn = useLocale() === 'en';
  const metricsRef = useRef<HTMLSpanElement | null>(null);
  const [activeCitation, setActiveCitation] = useState<string | null>(null);

  const onMetrics = useCallback(
    (metrics: MarkdownMetrics) => {
      const node = metricsRef.current;
      if (!node) return;
      node.textContent = isEn
        ? `Renders: ${metrics.renderCount} · Preprocess: ${metrics.remarkMs.toFixed(1)} ms · Commit: ${metrics.commitMs.toFixed(1)} ms`
        : `渲染 ${metrics.renderCount} 次 · 预处理 ${metrics.remarkMs.toFixed(1)} ms · 提交 ${metrics.commitMs.toFixed(1)} ms`;
    },
    [isEn],
  );

  const components = useMemo<NonNullable<MarkdownContentProps['components']>>(
    () => ({
      a: ({ href, children, ...props }) => {
        if (href?.startsWith('cite://')) {
          return (
            <button
              type="button"
              className="demo-cite-link"
              onClick={() => setActiveCitation(href)}
            >
              {children}
            </button>
          );
        }
        return (
          <a href={href} {...props}>
            {children}
          </a>
        );
      },
    }),
    [],
  );

  const citations = isEn ? DEMO_CITATIONS_EN : DEMO_CITATIONS_ZH;
  const citationInfo = activeCitation ? citations[activeCitation] : null;

  return (
    <div
      className={`demo-panel${dark ? ' dark' : ''}`}
      style={style}
      data-testid="demo-panel"
    >
      {citationInfo ? (
        <div className="demo-cite-banner" role="status">
          <div className="demo-cite-banner-body">
            <strong>{citationInfo.title}</strong>
            <span>{citationInfo.detail}</span>
          </div>
          <button
            type="button"
            className="demo-cite-banner-close"
            onClick={() => setActiveCitation(null)}
            aria-label={isEn ? 'Close citation note' : '关闭引用说明'}
          >
            {isEn ? 'Close' : '关闭'}
          </button>
        </div>
      ) : null}
      <SplitPanes
        label={isEn ? 'Streaming vs static comparison' : '流式与静态对照'}
        panes={[
          {
            id: 'stream',
            label: isEn ? 'Streaming' : '流式输出',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn
                    ? `Streaming output (auto-complete${incompleteMarkdown === 'placeholder' ? ' / skeleton' : ''})`
                    : `流式输出（未闭合语法自动补全${incompleteMarkdown === 'placeholder' ? ' / 骨架占位' : ''}）`}
                </span>
                <StreamingMarkdown
                  content={text}
                  hasNextChunk={hasNextChunk}
                  smooth={smooth ? { drainMs: 150, maxCharIntervalMs: 6 } : false}
                  enableAnimation={animate}
                  openLinksInNewTab={false}
                  urlTransform={demoUrlTransform}
                  components={components}
                  incompleteMarkdown={incompleteMarkdown}
                  incompleteMarkdownComponentMap={incompleteMarkdownComponentMap}
                  customTags={customTags}
                  customTagComponents={customTagComponents}
                  disableDefaultStyles={disableDefaultStyles}
                  debug={{ onMetrics }}
                />
                <span
                  className="pane-label"
                  data-testid="stream-metrics"
                  ref={metricsRef}
                />
              </>
            ),
          },
          {
            id: 'final',
            label: isEn ? 'Static final' : '静态终稿',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn ? 'Static final render (same full Markdown)' : '静态终稿（同一份完整文本）'}
                </span>
                <MarkdownContent
                  content={fullText}
                  openLinksInNewTab={false}
                  urlTransform={demoUrlTransform}
                  components={components}
                  customTags={customTags}
                  customTagComponents={customTagComponents}
                  disableDefaultStyles={disableDefaultStyles}
                />
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

export default StreamingPreview;
