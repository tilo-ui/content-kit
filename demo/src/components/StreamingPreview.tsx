/**
 * StreamingPreview — 流式 / 静态分屏对照 + 渲染指标读数
 *
 * 左侧 StreamingMarkdown 只持有当前已推流的前缀文本，右侧 MarkdownContent
 * 持有同一场景的完整终稿；两侧共用同一套 remark 插件、预处理与主题样式。
 * 指标通过 `debug.onMetrics` 回调写入 DOM 文本，避免 setState 触发自渲染循环。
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
import { SplitPanes } from './SplitPanes';

const DEMO_CITATIONS: Record<string, { title: string; detail: string }> = {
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

const demoUrlTransform: UrlTransform = (url) =>
  url.startsWith('cite://') ? url : defaultUrlTransform(url);

export interface StreamingPreviewProps {
  /** 当前已推流的前缀文本 */
  text: string;
  /** 同一场景的完整终稿 */
  fullText: string;
  /** 是否还有后续分片（控制补全与尾部光标） */
  hasNextChunk: boolean;
  /** 是否正在推进（控制末块动画） */
  animate: boolean;
  dark: boolean;
  style?: CSSProperties;
  /** 自定义标签白名单；两侧共用 */
  customTags?: string[];
  /** 自定义标签组件表；两侧共用 */
  customTagComponents?: CustomTagComponents;
  /** 左栏补全策略：complete 补全 / placeholder 骨架 */
  incompleteMarkdown?: IncompleteMarkdownMode;
  /** 骨架占位组件映射 */
  incompleteMarkdownComponentMap?: IncompleteMarkdownComponentMap;
  /** 是否关闭 table/ul/ol/pre/blockquote 默认样式 */
  disableDefaultStyles?: boolean;
  /** 是否启用自适应平滑排空（仅作用于左侧流式面板） */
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
  const metricsRef = useRef<HTMLSpanElement | null>(null);
  const [activeCitation, setActiveCitation] = useState<string | null>(null);
  const onMetrics = useCallback((metrics: MarkdownMetrics) => {
    const node = metricsRef.current;
    if (!node) return;
    node.textContent = `渲染 ${metrics.renderCount} 次 · 预处理 ${metrics.remarkMs.toFixed(1)} ms · 提交 ${metrics.commitMs.toFixed(1)} ms`;
  }, []);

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
    []
  );

  const citationInfo = activeCitation ? DEMO_CITATIONS[activeCitation] : null;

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
            aria-label="关闭引用说明"
          >
            关闭
          </button>
        </div>
      ) : null}
      <SplitPanes
        label="流式与静态对照"
        panes={[
          {
            id: 'stream',
            label: '流式输出',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">
                  流式输出（未闭合语法自动补全{incompleteMarkdown === 'placeholder' ? ' / 骨架占位' : ''}）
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
            label: '静态终稿',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">静态终稿（同一份完整文本）</span>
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
