/**
 * VoiceInput — RichEditor 右下角语音输入按钮与内容浮层
 *
 * 设计边界：
 *   1. 传输无关：麦克风采集与识别协议由宿主通过 `VoiceInputAdapter` 注入，
 *      同一份契约同时覆盖流式（多次 `onInterim` 实时出字）与非流式（`stop` 后一次性 `onFinal`）；
 *   2. 按需启用：`RichEditor` 仅在传入 `voiceInput` 配置时渲染本组件，未传时零 DOM、零副作用；
 *   3. 内容展示：录音期间在右下角浮层实时展示中间文本与计时，最终结果以单个事务插入
 *      启动时的光标/选区位置（整段可一次撤销），不破坏编辑历史；
 *   4. 样式完全消费随包 `--tk-*` 变量，零外部 UI/图标依赖。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { TextSelection } from 'prosemirror-state';
import { IconMic, IconStop, IconX } from './icons';

/** 语音输入按钮状态机 */
export type VoiceInputState = 'idle' | 'starting' | 'recording' | 'stopping' | 'error';

/**
 * 语音识别会话回调。
 * 时序契约：成功时调用 `onFinal`（可选后续 `onEnd`）；失败时调用 `onError`；
 * 会话被取消/超时且无结果时调用 `onEnd`。成功/失败后再次调用其余回调会被忽略。
 */
export interface VoiceInputHandlers {
  /** 流式中间文本（累计全文，用于浮层实时展示）；非流式接口可不调用 */
  onInterim: (text: string) => void;
  /** 最终识别文本（成功时调用一次，随后 SDK 插入编辑器并复位） */
  onFinal: (text: string) => void;
  /** 识别失败（错误消息会展示在浮层中，随后复位） */
  onError: (error: unknown) => void;
  /** 会话结束通知（成功/失败/取消/超时均可调用；用于无终态回调时复位） */
  onEnd?: () => void;
}

/**
 * 语音输入适配器：由宿主实现并注入，可薄封装任意流式或非流式 ASR 接口。
 * - 流式：`start` 后多次调用 `handlers.onInterim`，用户停止时 `stop()` 触发 `onFinal`；
 * - 非流式：`start` 后仅采集音频，用户停止时 `stop()` 发起一次性转写并回调 `onFinal`。
 */
export interface VoiceInputAdapter {
  /** 启动一次语音输入会话（建立连接/申请麦克风）；可返回 Promise，失败请调用 onError 或抛错 */
  start: (handlers: VoiceInputHandlers) => void | Promise<void>;
  /** 用户点击停止：结束采集并等待最终结果（通过 handlers.onFinal 返回） */
  stop: () => void | Promise<void>;
  /** 放弃本次输入：释放麦克风/连接，不再回调最终结果 */
  cancel: () => void | Promise<void>;
}

/** 语音输入按钮文案（可按需局部覆盖） */
export interface VoiceInputLabels {
  start: string;
  stop: string;
  starting: string;
  listening: string;
  recognizing: string;
  cancel: string;
  placeholder: string;
  emptyResult: string;
  error: string;
}

/** RichEditor 语音输入配置（传入即启用右下角语音输入按钮） */
export interface VoiceInputConfig {
  /** 语音识别适配器（流式或非流式均由宿主注入） */
  adapter: VoiceInputAdapter;
  /** 单独禁用语音按钮（编辑器整体 disabled 时始终禁用） */
  disabled?: boolean;
  /**
   * 最终文本插入位置：
   * - 'cursor'（默认）：启动时的光标/选区处；编辑器从未聚焦且选区停在文首时自动追加到文末
   * - 'end'：固定追加到文末
   */
  insertAt?: 'cursor' | 'end';
  /** 最终文本插入前的转换（如去掉口头禅、补充标点） */
  transformText?: (text: string) => string;
  /** 单次录音最长秒数，达到后自动触发 stop()；不传不限时 */
  maxDurationSeconds?: number;
  /** 文案覆盖 */
  labels?: Partial<VoiceInputLabels>;
  /** 挂到语音输入层上的自定义 className */
  className?: string;
}

const DEFAULT_VOICE_INPUT_LABELS: VoiceInputLabels = {
  start: '语音输入',
  stop: '停止语音输入',
  starting: '正在启动语音…',
  listening: '正在聆听…',
  recognizing: '正在识别…',
  cancel: '取消',
  placeholder: '开始说话后，识别内容会显示在这里',
  emptyResult: '未识别到声音内容',
  error: '语音输入失败，请重试',
};

/** 错误自动关闭时长（毫秒） */
const VOICE_ERROR_AUTO_HIDE_MS = 4000;

interface VoiceInsertRange {
  from: number;
  to: number;
}

export interface VoiceInputButtonProps {
  editor: Editor;
  config: VoiceInputConfig;
  /** 编辑器整体禁用态（来自 RichEditor disabled） */
  disabled?: boolean;
  /** RichEditor 的 dataTestId 前缀，派生子测试 ID（默认 tk-rich-editor） */
  dataTestId?: string;
}

function resolveErrorMessage(error: unknown): string {
  if (typeof error === 'string') return error.trim();
  if (error instanceof Error) return error.message.trim();
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message.trim();
  }
  return '';
}

function escapeHtmlText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * 解析最终文本的插入范围。
 * 编辑器从未聚焦时 ProseMirror 选区默认停在文首（from=to=1），
 * 此时直接点右下角语音按钮语义上应追加到文末，而不是插到首段之前。
 */
function resolveInsertRange(editor: Editor, insertAt: 'cursor' | 'end', editorHasFocused: boolean): VoiceInsertRange {
  const { doc, selection } = editor.state;
  if (insertAt === 'end') {
    const end = TextSelection.atEnd(doc);
    return { from: end.from, to: end.to };
  }
  if (!editorHasFocused && selection.from === 1 && selection.to === 1 && doc.content.size > 2) {
    const end = TextSelection.atEnd(doc);
    return { from: end.from, to: end.to };
  }
  return { from: selection.from, to: selection.to };
}

/**
 * 把识别文本写入编辑器：
 * - 单行：以纯文本节点内联插入（不经过 HTML 解析，`<` 等字符原样保留）；
 * - 多行：按行拆分构造安全 `<p>` 段落，整段以单个事务提交，一次撤销即可回退。
 *
 * 返回是否实际插入了非空内容。
 */
function insertVoiceTranscript(editor: Editor, rawText: string, range: VoiceInsertRange | null): boolean {
  if (!editor || editor.isDestroyed) return false;

  const normalized = rawText.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
  if (!normalized) return false;

  const lines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;

  const docSize = editor.state.doc.content.size;
  let from = range ? range.from : docSize;
  let to = range ? range.to : docSize;

  // 录制期间文档可能被外部重置或缩短：越界时回退到文末，避免抛错
  if (from > docSize - 1) {
    const end = TextSelection.atEnd(editor.state.doc);
    from = end.from;
    to = end.to;
  } else {
    from = Math.max(0, from);
    to = Math.min(Math.max(from, to), docSize);
  }

  if (lines.length === 1) {
    editor
      .chain()
      .focus()
      .insertContentAt({ from, to }, [{ type: 'text', text: lines[0] }])
      .run();
    return true;
  }

  const html = lines.map((line) => `<p>${escapeHtmlText(line)}</p>`).join('');
  editor.chain().focus().insertContentAt({ from, to }, html).run();
  return true;
}

export function VoiceInputButton({
  editor,
  config,
  disabled = false,
  dataTestId = 'tk-rich-editor',
}: VoiceInputButtonProps) {
  const labels = useMemo<VoiceInputLabels>(
    () => ({ ...DEFAULT_VOICE_INPUT_LABELS, ...(config.labels || {}) }),
    [config.labels],
  );

  const [status, setStatus] = useState<VoiceInputState>('idle');
  const [interimText, setInterimText] = useState('');
  const [errorDetail, setErrorDetail] = useState('');
  const [seconds, setSeconds] = useState(0);

  const statusRef = useRef<VoiceInputState>('idle');
  statusRef.current = status;

  const configRef = useRef(config);
  configRef.current = config;

  const labelsRef = useRef(labels);
  labelsRef.current = labels;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const sessionSeqRef = useRef(0);
  const activeAdapterRef = useRef<VoiceInputAdapter | null>(null);
  const insertionRangeRef = useRef<VoiceInsertRange | null>(null);
  const startedAtRef = useRef(0);
  const hasFocusedRef = useRef(false);

  const isBlocked = disabled || Boolean(config.disabled);

  // 记录编辑器是否曾聚焦，用于区分「用户主动把光标放到文首」与「从未聚焦默认文首选区」
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (editor.isFocused) hasFocusedRef.current = true;

    const handleFocus = () => {
      hasFocusedRef.current = true;
    };
    editor.on('focus', handleFocus);
    return () => {
      editor.off('focus', handleFocus);
    };
  }, [editor]);

  const resetLocalState = useCallback(() => {
    activeAdapterRef.current = null;
    setStatus('idle');
    setInterimText('');
    setErrorDetail('');
    setSeconds(0);
  }, []);

  const showError = useCallback((error: unknown) => {
    activeAdapterRef.current = null;
    const detail = resolveErrorMessage(error);
    setInterimText('');
    setErrorDetail(detail);
    setStatus('error');
  }, []);

  const startSession = useCallback(async () => {
    if (!editor || editor.isDestroyed) return;
    if (disabledRef.current || configRef.current.disabled) return;

    const activeConfig = configRef.current;
    const adapter = activeConfig.adapter;
    if (!adapter) return;

    const mySession = ++sessionSeqRef.current;
    const isStale = () => sessionSeqRef.current !== mySession;
    activeAdapterRef.current = adapter;

    insertionRangeRef.current = resolveInsertRange(
      editor,
      activeConfig.insertAt || 'cursor',
      hasFocusedRef.current,
    );

    setInterimText('');
    setErrorDetail('');
    setSeconds(0);
    setStatus('starting');
    startedAtRef.current = Date.now();

    const handlers: VoiceInputHandlers = {
      onInterim: (text) => {
        if (isStale()) return;
        setInterimText(typeof text === 'string' ? text : '');
      },
      onFinal: (text) => {
        if (isStale()) return;
        const raw = typeof text === 'string' ? text : '';
        let finalText = raw;
        if (activeConfig.transformText) {
          try {
            finalText = activeConfig.transformText(raw);
          } catch {
            finalText = raw;
          }
        }
        const inserted = insertVoiceTranscript(editor, finalText, insertionRangeRef.current);
        // 无论是否插入都终结本次会话，避免重复终态回调污染编辑器
        sessionSeqRef.current += 1;
        if (!inserted) {
          activeAdapterRef.current = null;
          setInterimText('');
          setErrorDetail(labelsRef.current.emptyResult);
          setStatus('error');
          return;
        }
        resetLocalState();
      },
      onError: (error) => {
        if (isStale()) return;
        sessionSeqRef.current += 1;
        showError(error);
      },
      onEnd: () => {
        if (isStale()) return;
        sessionSeqRef.current += 1;
        resetLocalState();
      },
    };

    try {
      const result = adapter.start(handlers);
      if (result && typeof (result as Promise<void>).then === 'function') {
        await (result as Promise<void>);
      }
      if (isStale()) return;
      startedAtRef.current = Date.now();
      setSeconds(0);
      setStatus('recording');
    } catch (error) {
      if (isStale()) return;
      sessionSeqRef.current += 1;
      showError(error);
    }
  }, [editor, resetLocalState, showError]);

  const stopSession = useCallback(() => {
    if (statusRef.current !== 'recording') return;
    if (!editor || editor.isDestroyed) return;

    const mySession = sessionSeqRef.current;
    setStatus('stopping');

    const adapter = activeAdapterRef.current || configRef.current.adapter;
    try {
      const result = adapter.stop();
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch((error) => {
          if (sessionSeqRef.current !== mySession) return;
          sessionSeqRef.current += 1;
          showError(error);
        });
      }
    } catch (error) {
      if (sessionSeqRef.current !== mySession) return;
      sessionSeqRef.current += 1;
      showError(error);
    }
  }, [editor, showError]);

  const stopSessionRef = useRef(stopSession);
  stopSessionRef.current = stopSession;

  const cancelSession = useCallback(() => {
    const current = statusRef.current;
    if (current === 'idle') return;

    const hasActiveSession =
      current === 'starting' || current === 'recording' || current === 'stopping';
    sessionSeqRef.current += 1;

    if (hasActiveSession) {
      try {
        const adapter = activeAdapterRef.current || configRef.current.adapter;
        const result = adapter.cancel();
        if (result && typeof (result as Promise<void>).catch === 'function') {
          (result as Promise<void>).catch(() => undefined);
        }
      } catch {
        // cancel 失败无需打断本地复位
      }
    }
    resetLocalState();
  }, [resetLocalState]);

  // 录音计时与最长时长保护
  useEffect(() => {
    if (status !== 'recording') return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setSeconds(elapsed);
      const limit = configRef.current.maxDurationSeconds;
      if (typeof limit === 'number' && limit > 0 && elapsed >= limit) {
        stopSessionRef.current();
      }
    };
    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [status]);

  // 错误提示自动收起，避免长期遮挡编辑器内容
  useEffect(() => {
    if (status !== 'error') return;
    const timer = window.setTimeout(() => {
      setStatus('idle');
      setInterimText('');
      setErrorDetail('');
    }, VOICE_ERROR_AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  // 编辑器被禁用或组件卸载时，中止仍在进行的会话，释放麦克风/连接
  useEffect(() => {
    if (!isBlocked) return;
    const current = statusRef.current;
    if (current === 'starting' || current === 'recording' || current === 'stopping') {
      cancelSession();
    }
  }, [isBlocked, cancelSession]);

  useEffect(() => {
    return () => {
      const current = statusRef.current;
      if (current === 'starting' || current === 'recording' || current === 'stopping') {
        sessionSeqRef.current += 1;
        try {
          const adapter = activeAdapterRef.current || configRef.current.adapter;
          const result = adapter.cancel();
          if (result && typeof (result as Promise<void>).catch === 'function') {
            (result as Promise<void>).catch(() => undefined);
          }
        } catch {
          // 卸载清理不再抛出
        }
      }
      activeAdapterRef.current = null;
    };
  }, []);

  const handleTriggerClick = useCallback(() => {
    if (disabledRef.current || configRef.current.disabled) return;
    const current = statusRef.current;
    if (current === 'recording') {
      stopSession();
      return;
    }
    if (current === 'idle' || current === 'error') {
      void startSession();
    }
  }, [startSession, stopSession]);

  const isBusy = status === 'starting' || status === 'stopping';
  const isRecording = status === 'recording';

  const testIds = {
    layer: `${dataTestId}-voice-input`,
    panel: `${dataTestId}-voice-input-panel`,
    label: `${dataTestId}-voice-input-label`,
    timer: `${dataTestId}-voice-input-timer`,
    text: `${dataTestId}-voice-input-text`,
    error: `${dataTestId}-voice-input-error`,
    cancel: `${dataTestId}-voice-input-cancel`,
    button: `${dataTestId}-voice-input-button`,
  };

  const statusLabel =
    status === 'starting'
      ? labels.starting
      : status === 'recording'
        ? labels.listening
        : status === 'stopping'
          ? labels.recognizing
          : labels.error;

  const triggerTitle = status === 'recording' ? labels.stop : labels.start;

  return (
    <div
      className={`tk-voice-input${config.className ? ` ${config.className}` : ''}`}
      data-testid={testIds.layer}
      data-state={status}
    >
      {status !== 'idle' && (
        <div
          className={`tk-voice-input__panel tk-voice-input__panel--${status}`}
          data-testid={testIds.panel}
          role={status === 'error' ? 'alert' : 'status'}
          aria-live={status === 'error' ? 'assertive' : 'polite'}
        >
          <div className="tk-voice-input__header">
            {isRecording && <span className="tk-voice-input__dot" aria-hidden="true" />}
            <span className="tk-voice-input__label" data-testid={testIds.label}>
              {statusLabel}
            </span>
            {(isRecording || status === 'stopping') && (
              <span className="tk-voice-input__timer" data-testid={testIds.timer}>
                {formatDuration(seconds)}
              </span>
            )}
            <button
              type="button"
              className="tk-voice-input__cancel"
              data-testid={testIds.cancel}
              aria-label={labels.cancel}
              title={labels.cancel}
              onClick={cancelSession}
            >
              <IconX width={12} height={12} />
            </button>
          </div>
          {status === 'error' ? (
            errorDetail ? (
              <div className="tk-voice-input__error" data-testid={testIds.error}>
                {errorDetail}
              </div>
            ) : null
          ) : (
            <div
              className="tk-voice-input__text"
              data-testid={testIds.text}
              data-empty={interimText ? 'false' : 'true'}
            >
              {interimText || labels.placeholder}
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        className={`tk-voice-input__trigger${isRecording ? ' tk-voice-input__trigger--recording' : ''}`}
        data-testid={testIds.button}
        aria-label={triggerTitle}
        aria-pressed={isRecording}
        aria-busy={isBusy}
        title={triggerTitle}
        disabled={isBlocked || isBusy}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleTriggerClick}
      >
        {isBusy ? (
          <span className="tk-voice-input__spinner" aria-hidden="true" />
        ) : isRecording ? (
          <IconStop />
        ) : (
          <IconMic />
        )}
      </button>
    </div>
  );
}