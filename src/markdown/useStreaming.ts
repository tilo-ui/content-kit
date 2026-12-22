/**
 * useStreaming — 纯显示节奏调度 Hook
 *
 * 只负责把宿主持有的完整 source 按 char / sentence 节奏逐步显示，不解析 Markdown，
 * 也不接管 SSE 真实状态。`flush()` 立即展示全部内容并停止定时器。
 */
import * as React from 'react';

export type StreamingUnit = 'char' | 'sentence';

export interface StreamingSmoothOptions {
  /** 目标排空时间窗（毫秒）：突发大块文本到达时在此窗口内自适应提速追赶，默认 150。 */
  drainMs?: number;
  /** 逐字释放的最大单步间隔（毫秒）：积压较少时控制最慢打字节奏，默认 6。 */
  maxCharIntervalMs?: number;
}

export interface UseStreamingOptions {
  unit?: StreamingUnit;
  intervalMs?: number;
  enabled?: boolean;
  /** 启用自适应排空窗口（毫秒）；设置 drainMs 或 maxCharIntervalMs 任一项即进入自适应模式。 */
  drainMs?: number;
  /** 自适应模式下的最大单步间隔（毫秒）。 */
  maxCharIntervalMs?: number;
  /** 初始挂载时展示策略：'empty'（默认，保持兼容）或 'source'（已有静态内容不重播）。 */
  initialDisplayed?: 'empty' | 'source';
}

export interface UseStreamingResult {
  displayed: string;
  isPending: boolean;
  flush: () => void;
}

const DEFAULT_DRAIN_MS = 150;
const DEFAULT_MAX_CHAR_INTERVAL_MS = 6;
const SENTENCE_END_RE = /[。！？!?；;\n]/;

/** 代理对安全推进：避免劈裂 UTF-16 高低代理对（如 Emoji）。 */
function advanceSafe(source: string, from: number, count: number): number {
  let end = Math.min(from + Math.max(1, count), source.length);
  if (end < source.length) {
    const prev = source.charCodeAt(end - 1);
    const next = source.charCodeAt(end);
    if (prev >= 0xd800 && prev <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
      end += 1;
    }
  }
  return end;
}

function nextSentenceBoundary(source: string, from: number): number {
  for (let i = from; i < source.length; i += 1) {
    if (SENTENCE_END_RE.test(source[i])) return i + 1;
  }
  return source.length;
}

function nextBoundary(
  source: string,
  from: number,
  unit: StreamingUnit,
  adaptive: boolean,
  drainMs: number,
  baseTickMs: number,
  drainEndMs: number | null
): number {
  if (unit === 'sentence') return nextSentenceBoundary(source, from);
  if (!adaptive) return advanceSafe(source, from, 1);
  const backlog = source.length - from;
  const remainingMs = drainEndMs === null ? drainMs : Math.max(0, drainEndMs - Date.now());
  if (backlog * baseTickMs <= remainingMs) return advanceSafe(source, from, 1);
  const remainingTicks = Math.max(1, Math.ceil(remainingMs / baseTickMs));
  const step = Math.max(1, Math.ceil(backlog / remainingTicks));
  return advanceSafe(source, from, step);
}

/**
 * 将完整文本按节奏逐步显示。
 *
 * @param source 宿主持有的完整文本（流式累积值）
 * @param options 节奏参数
 * @returns displayed / isPending / flush
 */
export function useStreaming(source: string, options: UseStreamingOptions = {}): UseStreamingResult {
  const {
    unit = 'char',
    intervalMs = 16,
    enabled = true,
    drainMs,
    maxCharIntervalMs,
    initialDisplayed = 'empty',
  } = options;
  const adaptive = drainMs !== undefined || maxCharIntervalMs !== undefined;
  const effectiveDrainMs = Math.max(1, drainMs ?? DEFAULT_DRAIN_MS);
  const tickMs = adaptive ? Math.max(1, maxCharIntervalMs ?? DEFAULT_MAX_CHAR_INTERVAL_MS) : intervalMs;
  const optionsKey = `${unit}:${intervalMs}:${drainMs ?? ''}:${maxCharIntervalMs ?? ''}`;

  const [initialText] = React.useState(() =>
    enabled && initialDisplayed !== 'source' ? '' : source
  );
  const [displayed, setDisplayed] = React.useState(initialText);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = React.useRef(initialText.length);
  const displayedRef = React.useRef(initialText);
  const sourceRef = React.useRef(source);
  const lastSourceLenRef = React.useRef(initialText.length);
  const drainEndRef = React.useRef<number | null>(null);
  const enabledRef = React.useRef(enabled);
  const optionsKeyRef = React.useRef(optionsKey);
  sourceRef.current = source;
  enabledRef.current = enabled;

  React.useEffect(() => {
    if (!enabled) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      drainEndRef.current = null;
      lastSourceLenRef.current = source.length;
      progressRef.current = source.length;
      displayedRef.current = source;
      setDisplayed(source);
      return;
    }

    if (optionsKey !== optionsKeyRef.current) {
      optionsKeyRef.current = optionsKey;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      drainEndRef.current = null;
    }

    // 源回退 / 内容被替换时重新起跑；纯追加则保留已有进度与既有 timer。
    if (source.length < progressRef.current || !source.startsWith(displayedRef.current)) {
      progressRef.current = 0;
      displayedRef.current = '';
      lastSourceLenRef.current = 0;
      drainEndRef.current = null;
      setDisplayed('');
    }
    if (adaptive && source.length > lastSourceLenRef.current) {
      drainEndRef.current = Date.now() + effectiveDrainMs;
      lastSourceLenRef.current = source.length;
    } else if (source.length > lastSourceLenRef.current) {
      lastSourceLenRef.current = source.length;
    }
    if (source.length > progressRef.current && !timerRef.current) {
      const tick = () => {
        timerRef.current = null;
        if (!enabledRef.current) return;
        const target = sourceRef.current;
        if (progressRef.current >= target.length) return;
        const nextLen = nextBoundary(
          target,
          progressRef.current,
          unit,
          adaptive,
          effectiveDrainMs,
          tickMs,
          drainEndRef.current
        );
        progressRef.current = nextLen;
        const next = target.slice(0, nextLen);
        displayedRef.current = next;
        setDisplayed(next);
        if (nextLen < target.length) {
          timerRef.current = setTimeout(tick, tickMs);
        } else {
          drainEndRef.current = null;
        }
      };
      timerRef.current = setTimeout(tick, tickMs);
    }
  }, [source, enabled, unit, adaptive, effectiveDrainMs, tickMs, optionsKey]);

  // 卸载时只清理 timer；source 变化不再 cleanup 并重建，避免连续增量永远等不到 tick。
  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    },
    []
  );

  const flush = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    drainEndRef.current = null;
    lastSourceLenRef.current = sourceRef.current.length;
    progressRef.current = sourceRef.current.length;
    displayedRef.current = sourceRef.current;
    setDisplayed(sourceRef.current);
  }, []);

  return { displayed, isPending: displayed.length < source.length, flush };
}
