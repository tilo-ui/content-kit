/**
 * DemoSection — 在线交互式综合演示（/markdown 入口，中英双语）
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { themeStyle } from '@tilo-ui/content-kit/theme';
import { useLocale } from './i18n';
import { tokenizeForDemo } from './sample';
import { SHOWCASE_CUSTOM_TAGS, getShowcaseSample } from './data/showcase';
import DemoCard from './components/DemoCard';
import { StreamingPreview } from './components/StreamingPreview';
import { SHOWCASE_TAG_COMPONENTS } from './components/ShowcaseTags';
import { SHOWCASE_SKELETONS } from './components/DemoSkeleton';

const SPEED_OPTIONS_ZH = [
  { label: '慢速', value: 60 },
  { label: '常速', value: 30 },
  { label: '极速', value: 12 },
] as const;

const SPEED_OPTIONS_EN = [
  { label: 'Slow', value: 60 },
  { label: 'Normal', value: 30 },
  { label: 'Fast', value: 12 },
] as const;

const DARK_TOKENS = {
  'text-main': '#e5e7eb',
  'text-body': '#cbd5e1',
  'text-muted': '#94a3b8',
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  tertiary: '#60a5fa',
  'surface-low': '#1b2540',
  'table-border': '#334155',
} as const;

const CUSTOM_TAGS = [...SHOWCASE_CUSTOM_TAGS];

export function DemoSection() {
  const locale = useLocale();
  const isEn = locale === 'en';
  const sample = useMemo(() => getShowcaseSample(locale), [locale]);
  const chunks = useMemo(() => tokenizeForDemo(sample), [sample]);
  const speedOptions = isEn ? SPEED_OPTIONS_EN : SPEED_OPTIONS_ZH;

  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(30);
  const [emitted, setEmitted] = useState(0);
  const [dark, setDark] = useState(false);
  const [placeholder, setPlaceholder] = useState(false);
  const [disableStyles, setDisableStyles] = useState(false);
  const [smooth, setSmooth] = useState(true);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const autoStartedRef = useRef(false);

  // 切换语言时重置到新样稿起点
  useEffect(() => {
    setEmitted(0);
    setPlaying(false);
    autoStartedRef.current = false;
  }, [locale]);

  const done = emitted >= chunks.length;
  const isStreaming = playing && !done;
  const hasNextChunk = emitted < chunks.length;
  const text = useMemo(() => chunks.slice(0, emitted).join(''), [chunks, emitted]);

  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setInterval(() => {
      setEmitted((prev) => Math.min(prev + 1, chunks.length));
    }, speed);
    return () => window.clearInterval(timer);
  }, [playing, done, speed, chunks.length]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (autoStartedRef.current || !entries.some((entry) => entry.isIntersecting)) return;
        autoStartedRef.current = true;
        setPlaying(true);
        observer.disconnect();
      },
      { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [locale]);

  const onPlayClick = () => {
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

  const themeResult = useMemo(() => themeStyle(dark ? DARK_TOKENS : {}), [dark]);
  const progress = Math.round((emitted / Math.max(chunks.length, 1)) * 100);

  return (
    <DemoCard
      id="demo"
      entry="/markdown"
      title={isEn ? 'Interactive Streaming Showcase' : '能力导览（流式生成）'}
      description={
        isEn ? (
          <>
            This document is rendered by <code>StreamingMarkdown</code> and{' '}
            <code>MarkdownContent</code> itself. Scroll in to auto-play; left streams token by
            token while right displays the identical final render with shared plugins and theme.
          </>
        ) : (
          <>
            下面这篇文档由 <code> StreamingMarkdown </code> 和
            <code> MarkdownContent </code> 自己渲染，内容就是这套 SDK 的能力导览。
            滚动进入会自动开演；左侧流式、右侧终稿，同一份 Markdown、同一套插件与主题。
          </>
        )
      }
    >
      <div className="demo-toolbar">
        <div className="demo-controls">
          <label className="demo-check">
            <input
              type="checkbox"
              checked={smooth}
              onChange={(e) => setSmooth(e.target.checked)}
            />
            {isEn ? 'Smooth drain' : '平滑排空'}
          </label>
          <label className="demo-check">
            <input
              type="checkbox"
              checked={placeholder}
              onChange={(e) => setPlaceholder(e.target.checked)}
            />
            {isEn ? 'Skeleton placeholder' : '骨架占位'}
          </label>
          <label className="demo-check">
            <input
              type="checkbox"
              checked={disableStyles}
              onChange={(e) => setDisableStyles(e.target.checked)}
            />
            {isEn ? 'Disable default styles' : '关闭默认样式'}
          </label>
          <select
            id="stream-speed"
            aria-label={isEn ? 'Streaming speed' : '推流速度'}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="demo-select"
          >
            {speedOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button className="btn" onClick={onPlayClick}>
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
              ? 'Complete'
              : '推流完成'
            : isStreaming
              ? isEn
                ? 'Streaming'
                : '推流中'
              : isEn
                ? 'Ready'
                : '待开始'}{' '}
          · {emitted}/{chunks.length} {isEn ? 'chunks' : '片'}
        </span>
      </div>

      <div ref={stageRef} className="demo-stage">
        <StreamingPreview
          text={text}
          fullText={sample}
          hasNextChunk={hasNextChunk}
          animate={isStreaming}
          dark={dark}
          style={themeResult.style as CSSProperties}
          customTags={CUSTOM_TAGS}
          customTagComponents={SHOWCASE_TAG_COMPONENTS}
          incompleteMarkdown={placeholder ? 'placeholder' : 'complete'}
          incompleteMarkdownComponentMap={placeholder ? SHOWCASE_SKELETONS : undefined}
          disableDefaultStyles={disableStyles}
          smooth={smooth}
        />
      </div>
    </DemoCard>
  );
}

export default DemoSection;
