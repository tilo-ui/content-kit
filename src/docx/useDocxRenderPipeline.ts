/**
 * useDocxRenderPipeline — DocxPreview 本地后台渲染与受控直渲状态机 Hook
 */

import * as React from 'react';
import { getDocxEngineClient, invalidateDocxEngine } from './engine';
import { sanitizeDocxError } from './hooks';
import { getDocxMessages } from './i18n';
import {
  DOCX_COMMENT_RENDER_MODE,
  DOCX_PAGINATION_MODE,
  DOCX_REVISION_PRESENTATION,
  type DocxCommentEntry,
  type DocxConversionOptions,
  type DocxLocale,
  type DocxReviewStats,
  type DocxRevisionEntry,
} from './types';

export function buildDocxConversionOptions(
  showRevisions: boolean,
  paginated = false,
  locale: DocxLocale = 'zh',
): DocxConversionOptions {
  return {
    renderTrackedChanges: showRevisions,
    showInsertionsAndDeletions: showRevisions,
    showDeletedContent: showRevisions,
    showFormattingChanges: showRevisions,
    revisionPresentation: DOCX_REVISION_PRESENTATION.Word,
    commentRenderMode: DOCX_COMMENT_RENDER_MODE.Inline,
    paginationMode: paginated ? DOCX_PAGINATION_MODE.Paginated : DOCX_PAGINATION_MODE.None,
    renderHeadersAndFooters: true,
    renderFootnotesAndEndnotes: true,
    documentLanguage: locale === 'en' ? 'en-US' : 'zh-CN',
    stampAnchors: true,
  };
}

export interface UseDocxRenderPipelineParams {
  data: ArrayBuffer | Uint8Array | null;
  workerUrl: string;
  wasmBasePath: string;
  isControlledHtml: boolean;
  controlledHtml?: string;
  controlledRevisions?: DocxRevisionEntry[];
  controlledComments?: DocxCommentEntry[];
  showRevisions: boolean;
  paginated: boolean;
  locale: DocxLocale;
  onNumPagesChangeRef: React.RefObject<((numPages: number | null) => void) | undefined>;
  onStatsChangeRef: React.RefObject<((stats: DocxReviewStats) => void) | undefined>;
  onRenderErrorRef: React.RefObject<((error: Error) => void) | undefined>;
  onNewDocumentReset: () => void;
}

export interface UseDocxRenderPipelineResult {
  html: string;
  revisions: DocxRevisionEntry[];
  comments: DocxCommentEntry[];
  loading: boolean;
  error: string | null;
  handleRetry: () => void;
}

export function useDocxRenderPipeline({
  data,
  workerUrl,
  wasmBasePath,
  isControlledHtml,
  controlledHtml,
  controlledRevisions,
  controlledComments,
  showRevisions,
  paginated,
  locale,
  onNumPagesChangeRef,
  onStatsChangeRef,
  onRenderErrorRef,
  onNewDocumentReset,
}: UseDocxRenderPipelineParams): UseDocxRenderPipelineResult {
  const t = getDocxMessages(locale);
  const renderSeqRef = React.useRef(0);
  const loadedDataRef = React.useRef<ArrayBuffer | Uint8Array | null>(null);
  const onNewDocumentResetRef = React.useRef(onNewDocumentReset);
  onNewDocumentResetRef.current = onNewDocumentReset;

  const [retryTick, setRetryTick] = React.useState(0);
  const [renderedHtml, setRenderedHtml] = React.useState('');
  const [renderedRevisions, setRenderedRevisions] = React.useState<DocxRevisionEntry[]>([]);
  const [renderedComments, setRenderedComments] = React.useState<DocxCommentEntry[]>([]);
  const [loading, setLoading] = React.useState(!isControlledHtml && Boolean(data));
  const [error, setError] = React.useState<string | null>(null);

  const html = isControlledHtml ? (controlledHtml ?? '') : renderedHtml;
  const revisions = isControlledHtml
    ? (controlledRevisions ?? [])
    : (controlledRevisions ?? renderedRevisions);
  const comments = isControlledHtml
    ? (controlledComments ?? [])
    : (controlledComments ?? renderedComments);

  // 受控 HTML 变化时上报统计并清理本地状态
  React.useEffect(() => {
    if (!isControlledHtml) return;
    renderSeqRef.current += 1;
    loadedDataRef.current = null;
    setLoading(false);
    setError(null);
    onNewDocumentResetRef.current();
    onStatsChangeRef.current?.({
      revisionsCount: revisions.length,
      commentsCount: comments.length,
      hasReviewMarks: revisions.length > 0 || comments.length > 0,
    });
  }, [isControlledHtml, controlledHtml, revisions.length, comments.length, onStatsChangeRef]);

  // 本地渲染管线：data 变化时并行拉取 HTML/修订/批注；仅 showRevisions 或 paginated 变化时只重转 HTML
  React.useEffect(() => {
    if (isControlledHtml) return;

    if (!data) {
      renderSeqRef.current += 1;
      loadedDataRef.current = null;
      setRenderedHtml('');
      setRenderedRevisions([]);
      setRenderedComments([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (!workerUrl || !wasmBasePath) {
      setLoading(false);
      setError(t.missingPreviewConfig);
      return;
    }

    const seq = ++renderSeqRef.current;
    const controller = new AbortController();
    const isNewDocument = loadedDataRef.current !== data;
    setLoading(true);
    setError(null);
    if (isNewDocument) {
      loadedDataRef.current = null;
      setRenderedHtml('');
      setRenderedRevisions([]);
      setRenderedComments([]);
      onNewDocumentResetRef.current();
    }

    (async () => {
      try {
        const client = await getDocxEngineClient(workerUrl, wasmBasePath);
        if (seq !== renderSeqRef.current || controller.signal.aborted) return;

        const options = buildDocxConversionOptions(showRevisions, paginated, locale);

        if (isNewDocument) {
          const [nextHtml, nextRevisions, nextComments] = await Promise.all([
            client.convertDocxToHtml(data, options, controller.signal),
            client.getRevisions(data, controller.signal),
            client.getComments(data, controller.signal),
          ]);
          if (seq !== renderSeqRef.current || controller.signal.aborted) return;
          loadedDataRef.current = data;
          setRenderedHtml(nextHtml);
          setRenderedRevisions(nextRevisions);
          setRenderedComments(nextComments);
          onStatsChangeRef.current?.({
            revisionsCount: nextRevisions.length,
            commentsCount: nextComments.length,
            hasReviewMarks: nextRevisions.length > 0 || nextComments.length > 0,
          });
          onNumPagesChangeRef.current?.(null);
        } else {
          const nextHtml = await client.convertDocxToHtml(data, options, controller.signal);
          if (seq !== renderSeqRef.current || controller.signal.aborted) return;
          setRenderedHtml(nextHtml);
        }
        setLoading(false);
      } catch (err) {
        if (seq !== renderSeqRef.current || controller.signal.aborted) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        const { normalized, safeMessage } = sanitizeDocxError(err, t.renderFailed);
        setError(safeMessage);
        setLoading(false);
        onRenderErrorRef.current?.(normalized);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    isControlledHtml,
    data,
    workerUrl,
    wasmBasePath,
    showRevisions,
    paginated,
    locale,
    retryTick,
    t.missingPreviewConfig,
    t.renderFailed,
    onNumPagesChangeRef,
    onStatsChangeRef,
    onRenderErrorRef,
  ]);

  const handleRetry = React.useCallback(() => {
    if (workerUrl && wasmBasePath) invalidateDocxEngine(workerUrl, wasmBasePath);
    setRetryTick((tick) => tick + 1);
  }, [workerUrl, wasmBasePath]);

  return {
    html,
    revisions,
    comments,
    loading,
    error,
    handleRetry,
  };
}
