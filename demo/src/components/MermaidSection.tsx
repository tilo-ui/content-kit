/**
 * MermaidSection — /mermaid 子入口演示（中英双语）
 */
import { Children, useEffect, useMemo, useState, type CSSProperties, type ComponentType } from 'react';
import type { Components } from 'react-markdown';
import { MarkdownContent, defaultMarkdownComponents } from '@tilo-ui/content-kit/markdown';
import { MermaidDiagram } from '@tilo-ui/content-kit/mermaid';
import { themeStyle } from '@tilo-ui/content-kit/theme';
import { useLocale } from '../i18n';
import DemoCard from './DemoCard';
import { CodeSample } from './CodeSample';
import Accordion from './Accordion';
import { SNIPPETS } from '../data/snippets';

const STREAM_CODE_ZH = `graph TD
  A[收到 SSE 分片] --> B{代码围栏闭合?}
  B -- 是 --> C[动态 import mermaid]
  C --> D[串行 parse + render]
  D --> E[替换为 SVG]
  B -- 否 --> F[源码占位，不渲染]`;

const STREAM_CODE_EN = `graph TD
  A[Receive SSE chunk] --> B{Fence closed?}
  B -- Yes --> C[Dynamic import mermaid]
  C --> D[Serialized parse + render]
  D --> E[Swap to SVG]
  B -- No --> F[Show source placeholder]`;

const ERROR_CODE_ZH = `graph TD
  A[开始] --> B{判断}
  B -->|是| C[这里故意漏掉节点] -->`;

const ERROR_CODE_EN = `graph TD
  A[Start] --> B{Check}
  B -->|Yes| C[Missing target node] -->`;

const DARK_TOKENS = {
  'text-main': '#e5e7eb',
  'text-body': '#cbd5e1',
  'text-muted': '#94a3b8',
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  tertiary: '#60a5fa',
  'surface-low': '#1b2540',
} as const;

function buildMarkdown(code: string, closed: boolean, isEn: boolean): string {
  return [
    isEn ? '### Mermaid Code Block' : '### Mermaid 代码块',
    '',
    isEn
      ? 'Parsed by `MarkdownContent`; the host replaces `language-mermaid` code blocks with `MermaidDiagram`.'
      : '这段围栏由 `MarkdownContent` 解析；宿主把 `language-mermaid` 的 code 渲染器换成 `MermaidDiagram`。',
    '',
    '```mermaid',
    `${code}${closed ? '\n```' : ''}`,
  ].join('\n');
}

export function MermaidSection() {
  const isEn = useLocale() === 'en';
  const streamCode = isEn ? STREAM_CODE_EN : STREAM_CODE_ZH;
  const errorCode = isEn ? ERROR_CODE_EN : ERROR_CODE_ZH;

  const [emitted, setEmitted] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setEmitted(0);
    setPlaying(false);
  }, [isEn]);

  const done = emitted >= streamCode.length;
  const partialCode = streamCode.slice(0, emitted);
  const content = useMemo(
    () => buildMarkdown(partialCode, done, isEn),
    [partialCode, done, isEn],
  );
  const themeResult = useMemo(() => themeStyle(dark ? DARK_TOKENS : {}), [dark]);

  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setInterval(() => {
      setEmitted((prev) => Math.min(prev + 6, streamCode.length));
    }, 50);
    return () => window.clearInterval(timer);
  }, [playing, done, streamCode.length]);

  const onPlay = () => {
    if (done) {
      setEmitted(0);
      setPlaying(true);
      return;
    }
    setPlaying((prev) => !prev);
  };

  const onReset = () => {
    setPlaying(false);
    setEmitted(0);
  };

  const onFinish = () => {
    setPlaying(false);
    setEmitted(streamCode.length);
  };

  const components = useMemo<Components>(() => {
    const DefaultCode = defaultMarkdownComponents.code as
      | ComponentType<Record<string, unknown>>
      | undefined;
    return {
      ...defaultMarkdownComponents,
      code: (props) => {
        const { className, children } = props;
        if (typeof className === 'string' && className.includes('language-mermaid')) {
          const source = Children.toArray(children).join('');
          return (
            <MermaidDiagram
              code={source.replace(/\n$/, '')}
              hasNextChunk={!done}
              theme="auto"
              className="mermaid-demo-diagram"
            />
          );
        }
        return DefaultCode ? <DefaultCode {...props} /> : <code {...props} />;
      },
    };
  }, [done]);

  const progress = Math.round((emitted / Math.max(streamCode.length, 1)) * 100);

  return (
    <DemoCard
      id="mermaid"
      entry="/mermaid"
      title={isEn ? 'Mermaid Diagrams' : 'Mermaid 图表'}
      description={
        isEn ? (
          <>
            Independent sub-entry loaded on demand: <code>mermaid</code> is imported dynamically on
            the client only after the fence closes. Syntax errors fall back to copyable source text
            without affecting surrounding content.
          </>
        ) : (
          <>
            独立子入口，按需加载：只有导入 <code>/mermaid</code> 且宿主安装了
            <code>mermaid</code> 时才拉起运行时。未闭合代码块先显示源码，闭合后渲染；
            语法错误回退为可复制的源码，页面其余内容不受影响。
          </>
        )
      }
    >
      <div className="demo-toolbar">
        <div className="demo-controls">
          <button className="btn" onClick={onPlay}>
            {done
              ? isEn
                ? 'Replay'
                : '重播'
              : playing
                ? isEn
                  ? 'Pause'
                  : '暂停'
                : isEn
                  ? 'Start stream'
                  : '开始推流'}
          </button>
          <button className="btn ghost" onClick={onReset}>
            {isEn ? 'Reset' : '重置'}
          </button>
          <button className="btn ghost" onClick={onFinish}>
            {isEn ? 'Complete now' : '直接完成'}
          </button>
          <button className="btn ghost" onClick={() => setDark((prev) => !prev)}>
            {dark ? (isEn ? 'Light' : '亮色') : isEn ? 'Dark' : '暗色'}
          </button>
        </div>
      </div>

      <div className="demo-progress" aria-live="off">
        <div className="demo-progress-bar">
          <div className="demo-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="demo-progress-text">
          {done
            ? isEn
              ? 'Fence closed'
              : '围栏已闭合'
            : playing
              ? isEn
                ? 'Streaming'
                : '推流中'
              : isEn
                ? 'Ready'
                : '待开始'}{' '}
          · {emitted}/{streamCode.length} {isEn ? 'chars' : '字符'}
        </span>
      </div>

      <div
        className={`tk-content mermaid-demo-scope${dark ? ' dark' : ''}`}
        style={themeResult.style as CSSProperties}
        data-theme={dark ? 'dark' : 'light'}
      >
        <div className="mermaid-demo-grid">
          <div className="mermaid-demo-pane">
            <span className="pane-label">
              {isEn ? 'Markdown fence → MermaidDiagram' : 'Markdown 代码块 → MermaidDiagram'}
            </span>
            <MarkdownContent content={content} components={components} openLinksInNewTab={false} />
          </div>
          <div className="mermaid-demo-pane">
            <span className="pane-label">
              {isEn ? 'Error fallback (copyable source & retry)' : '错误回退（源码可复制、可重试）'}
            </span>
            <MermaidDiagram code={errorCode} theme="auto" />
          </div>
        </div>
      </div>

      <Accordion
        id="mermaid-code"
        title={isEn ? 'Integration snippet' : '接入代码'}
        summary={
          isEn
            ? 'Replace language-mermaid inside the /markdown code renderer.'
            : '宿主在 /markdown 的 code 组件里识别 language-mermaid 并替换'
        }
      >
        <CodeSample code={SNIPPETS.mermaid} label={isEn ? '/mermaid setup' : '/mermaid 接入'} />
      </Accordion>
    </DemoCard>
  );
}

export default MermaidSection;
