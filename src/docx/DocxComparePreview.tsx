/**
 * DocxComparePreview — 双文档修订对比预览与变更归并卡片组件
 *
 * 设计要点：
 * - 本地模式先调用 1 次 `compareDocuments` 产出并缓存 `comparedBytes`，
 *   后续渲染、切换定稿/分页与导出修订对比稿全部复用同一份字节，不重复执行对比；
 * - 渲染走 `convertDocxToHtml`（保留原生锚点、Word 修订样式与中文配置）；
 * - 变更卡片默认由 `getRevisions(comparedBytes)` 经 `mergeRevisionsToChanges` 邻接归并；
 * - 支持受控模式直渲服务端预渲染 `html` 与 `changes`/`revisions`（不创建 Worker）。
 */

import * as React from 'react';
import { formatChineseDate } from './CommentPanel';
import { mergeRevisionsToChanges } from './compareUtils';
import { buildDocxConversionOptions, DocxPreview } from './DocxPreview';
import { getDocxEngineClient, invalidateDocxEngine } from './engine';
import { getDocxMessages } from './i18n';
import type {
  DocxCompareChangeItem,
  DocxComparePreviewProps,
  DocxPreviewHandle,
  DocxRevisionEntry,
} from './types';

const WIDE_BREAKPOINT_PX = 760;

export function DocxComparePreview({
  originalData = null,
  modifiedData = null,
  workerUrl = '',
  wasmBasePath = '',
  authorName: authorNameProp,
  caseInsensitive = false,
  html: controlledHtml,
  revisions: controlledRevisions,
  changes: controlledChanges,
  fileName: fileNameProp,
  showRevisions: controlledShowRevisions,
  onShowRevisionsChange,
  paginated: controlledPaginated,
  defaultPaginated = false,
  onPaginatedChange,
  loadingText: loadingTextProp,
  emptyText: emptyTextProp,
  noDiffText: noDiffTextProp,
  locale = 'zh',
  onCompareComplete,
  onCompareError,
  onResolveChange,
  onExportCompareDocx,
  onPaginateDocument,
  className = '',
  testId = 'docx-compare',
}: DocxComparePreviewProps) {
  const t = getDocxMessages(locale);
  const authorName = authorNameProp ?? t.defaultCompareAuthor;
  const fileName = fileNameProp ?? t.defaultCompareFileName;
  const loadingText = loadingTextProp ?? t.loadingCompare;
  const emptyText = emptyTextProp ?? t.compareEmpty;
  const noDiffText = noDiffTextProp ?? t.compareNoDiff;

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const previewRef = React.useRef<DocxPreviewHandle | null>(null);
  const seqRef = React.useRef(0);
  const comparedKeyRef = React.useRef<{
    orig: ArrayBuffer | Uint8Array;
    mod: ArrayBuffer | Uint8Array;
    author: string;
    ci: boolean;
  } | null>(null);
  const comparedBytesRef = React.useRef<Uint8Array | null>(null);

  const isControlledHtml = typeof controlledHtml === 'string';

  const [containerWidth, setContainerWidth] = React.useState(0);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [retryTick, setRetryTick] = React.useState(0);
  const [internalShowRevisions, setInternalShowRevisions] = React.useState(true);
  const [internalPaginated, setInternalPaginated] = React.useState(defaultPaginated);
  const [renderedHtml, setRenderedHtml] = React.useState('');
  const [renderedRevisions, setRenderedRevisions] = React.useState<DocxRevisionEntry[]>([]);
  const [comparedBytes, setComparedBytes] = React.useState<Uint8Array | null>(null);
  const [loading, setLoading] = React.useState(!isControlledHtml && Boolean(originalData && modifiedData));
  const [error, setError] = React.useState<string | null>(null);
  const [activeChangeId, setActiveChangeId] = React.useState<string | null>(null);

  const showRevisions = controlledShowRevisions ?? internalShowRevisions;
  const paginated = controlledPaginated ?? internalPaginated;
  const isWide = containerWidth === 0 || containerWidth >= WIDE_BREAKPOINT_PX;

  const onCompareCompleteRef = React.useRef(onCompareComplete);
  const onCompareErrorRef = React.useRef(onCompareError);
  onCompareCompleteRef.current = onCompareComplete;
  onCompareErrorRef.current = onCompareError;

  React.useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const updateWidth = (fallback?: number) => {
      const w = node.clientWidth || fallback || 0;
      if (w > 0) setContainerWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      updateWidth(entries[0]?.contentRect?.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const html = isControlledHtml ? (controlledHtml ?? '') : renderedHtml;
  const revisions = isControlledHtml ? (controlledRevisions ?? []) : renderedRevisions;
  const changes = React.useMemo<DocxCompareChangeItem[]>(
    () => controlledChanges ?? mergeRevisionsToChanges(revisions, { defaultAuthor: t.defaultReviewer }),
    [controlledChanges, revisions, t.defaultReviewer],
  );

  React.useEffect(() => {
    if (isControlledHtml) {
      seqRef.current += 1;
      comparedKeyRef.current = null;
      comparedBytesRef.current = null;
      setComparedBytes(null);
      setLoading(false);
      setError(null);
      return;
    }

    if (!originalData || !modifiedData) {
      seqRef.current += 1;
      comparedKeyRef.current = null;
      comparedBytesRef.current = null;
      setComparedBytes(null);
      setRenderedHtml('');
      setRenderedRevisions([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (!workerUrl || !wasmBasePath) {
      setLoading(false);
      setError(t.missingCompareConfig);
      return;
    }

    const seq = ++seqRef.current;
    const controller = new AbortController();
    const cachedKey = comparedKeyRef.current;
    const canReuseComparedBytes =
      comparedBytesRef.current !== null &&
      cachedKey !== null &&
      cachedKey.orig === originalData &&
      cachedKey.mod === modifiedData &&
      cachedKey.author === authorName &&
      cachedKey.ci === caseInsensitive;

    setLoading(true);
    setError(null);

    (async () => {
      try {
        const client = await getDocxEngineClient(workerUrl, wasmBasePath);
        if (seq !== seqRef.current || controller.signal.aborted) return;

        const convOptions = buildDocxConversionOptions(showRevisions, paginated, locale);

        if (canReuseComparedBytes && comparedBytesRef.current) {
          const nextHtml = await client.convertDocxToHtml(
            comparedBytesRef.current,
            convOptions,
            controller.signal,
          );
          if (seq !== seqRef.current || controller.signal.aborted) return;
          setRenderedHtml(nextHtml);
          setLoading(false);
          return;
        }

        const nextComparedBytes = await client.compareDocuments(
          originalData,
          modifiedData,
          { authorName, caseInsensitive },
          controller.signal,
        );
        if (seq !== seqRef.current || controller.signal.aborted) return;

        const [nextHtml, nextRevisions] = await Promise.all([
          client.convertDocxToHtml(nextComparedBytes, convOptions, controller.signal),
          client.getRevisions(nextComparedBytes, controller.signal),
        ]);
        if (seq !== seqRef.current || controller.signal.aborted) return;

        comparedKeyRef.current = {
          orig: originalData,
          mod: modifiedData,
          author: authorName,
          ci: caseInsensitive,
        };
        comparedBytesRef.current = nextComparedBytes;
        setComparedBytes(nextComparedBytes);
        setRenderedHtml(nextHtml);
        setRenderedRevisions(nextRevisions);
        setActiveChangeId(null);
        setLoading(false);

        const nextChanges = mergeRevisionsToChanges(nextRevisions, {
          defaultAuthor: t.defaultReviewer,
        });
        onCompareCompleteRef.current?.({
          comparedBytes: nextComparedBytes,
          html: nextHtml,
          revisions: nextRevisions,
          changes: nextChanges,
        });
      } catch (err) {
        if (seq !== seqRef.current || controller.signal.aborted) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        const normalized = err instanceof Error ? err : new Error(t.compareFailed);
        const safeMsg = /wasm|worker|docxodus/i.test(normalized.message)
          ? t.compareFailed
          : normalized.message || t.compareFailed;
        setError(safeMsg);
        setLoading(false);
        onCompareErrorRef.current?.(normalized);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    isControlledHtml,
    originalData,
    modifiedData,
    workerUrl,
    wasmBasePath,
    authorName,
    caseInsensitive,
    showRevisions,
    paginated,
    locale,
    retryTick,
  ]);

  const counts = React.useMemo(() => {
    let replace = 0;
    let insert = 0;
    let del = 0;
    for (const item of changes) {
      if (item.changeType === 'replace') replace += 1;
      else if (item.changeType === 'delete') del += 1;
      else insert += 1;
    }
    return { replace, insert, delete: del };
  }, [changes]);

  const handleToggleRevisions = (next: boolean) => {
    if (controlledShowRevisions === undefined) setInternalShowRevisions(next);
    onShowRevisionsChange?.(next);
  };

  const handleTogglePaginated = (next: boolean) => {
    if (controlledPaginated === undefined) setInternalPaginated(next);
    onPaginatedChange?.(next);
  };

  const handleRetry = () => {
    comparedKeyRef.current = null;
    comparedBytesRef.current = null;
    if (workerUrl && wasmBasePath) invalidateDocxEngine(workerUrl, wasmBasePath);
    setRetryTick((t) => t + 1);
  };

  const handleLocateChange = (item: DocxCompareChangeItem) => {
    setActiveChangeId(item.changeId);
    const fallback = (item.afterText || item.beforeText || '').trim();
    if (item.anchorId) {
      previewRef.current?.scrollToAnchor(item.anchorId, fallback);
      return;
    }
    if (fallback) {
      previewRef.current?.scrollToText(fallback);
    }
  };

  const hasNoDiff = !loading && Boolean(html) && changes.length === 0 && revisions.length === 0;
  const hasOnlyNonTextRevisions =
    !loading && Boolean(html) && changes.length === 0 && revisions.length > 0;

  const renderChangePanel = (variant: 'sidebar' | 'drawer') => {
    const isSidebar = variant === 'sidebar';
    const Wrapper = isSidebar ? 'aside' : 'section';
    return (
      <Wrapper
        className={isSidebar ? 'tk-docx-comments-sidebar' : 'tk-docx-comments-drawer'}
        data-testid={isSidebar ? `${testId}-changes` : `${testId}-changes-drawer`}
      >
        <div className="tk-docx-comments-title">{t.compareTitle(changes.length)}</div>
        <div className="tk-docx-comments-list">
          {changes.map((item) => {
            const isActive = activeChangeId === item.changeId;
            const typeLabel = t.changeTypes[item.changeType];
            const badgeClass =
              item.changeType === 'delete'
                ? 'tk-docx-rev-badge-del'
                : item.changeType === 'replace'
                  ? 'tk-docx-rev-badge-other'
                  : 'tk-docx-rev-badge-ins';
            return (
              <div
                key={item.changeId}
                data-testid={`${testId}-change-${item.changeId}`}
                data-active={isActive ? 'true' : 'false'}
                className={`tk-docx-comment-card${isActive ? ' tk-docx-comment-card-active' : ''}`}
                onClick={() => handleLocateChange(item)}
              >
                <div className="tk-docx-comment-header">
                  <span className={`tk-docx-rev-badge ${badgeClass}`}>{typeLabel}</span>
                  <span className="tk-docx-comment-author">{item.author || t.defaultReviewer}</span>
                  {item.date && (
                    <span className="tk-docx-comment-date">
                      {formatChineseDate(item.date)}
                    </span>
                  )}
                </div>
                <div className="tk-docx-compare-diff">
                  {item.changeType === 'replace' ? (
                    <>
                      <del className="tk-docx-diff-del">{item.beforeText}</del>
                      <span className="tk-docx-diff-arrow"> → </span>
                      <ins className="tk-docx-diff-ins">{item.afterText}</ins>
                    </>
                  ) : item.changeType === 'delete' ? (
                    <del className="tk-docx-diff-del">{item.beforeText}</del>
                  ) : (
                    <ins className="tk-docx-diff-ins">{item.afterText}</ins>
                  )}
                </div>
                {onResolveChange && (
                  <div className="tk-docx-compare-actions">
                    <button
                      type="button"
                      data-testid={`${testId}-accept-${item.changeId}`}
                      className="tk-docx-btn tk-docx-btn-accept"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolveChange(item, 'accept');
                      }}
                    >
                      {t.accept}
                    </button>
                    <button
                      type="button"
                      data-testid={`${testId}-reject-${item.changeId}`}
                      className="tk-docx-btn tk-docx-btn-reject"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolveChange(item, 'reject');
                      }}
                    >
                      {t.reject}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Wrapper>
    );
  };

  if (error) {
    return (
      <div
        ref={rootRef}
        data-testid={`${testId}-error`}
        className={`tk-docx-root tk-docx-state ${className}`.trim()}
      >
        <p className="tk-docx-error-text">{error}</p>
        {!isControlledHtml && (
          <button
            type="button"
            data-testid={`${testId}-retry-btn`}
            className="tk-docx-btn tk-docx-btn-primary"
            onClick={handleRetry}
          >
            {t.retry}
          </button>
        )}
      </div>
    );
  }

  if (!isControlledHtml && (!originalData || !modifiedData)) {
    return (
      <div
        ref={rootRef}
        data-testid={`${testId}-empty`}
        className={`tk-docx-root tk-docx-state ${className}`.trim()}
      >
        <p className="tk-docx-error-text">{emptyText}</p>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid={testId}
      className={`tk-docx-root tk-docx-compare ${className}`.trim()}
    >
      <div className="tk-docx-toolbar" data-testid={`${testId}-toolbar`}>
        <div className="tk-docx-toolbar-stats">
          {hasOnlyNonTextRevisions ? (
            <span className="tk-docx-stat-pill">{t.nonTextRevisionsPill(revisions.length)}</span>
          ) : (
            <>
              <span className="tk-docx-stat-pill">{t.changesPill(changes.length)}</span>
              {counts.replace > 0 && <span className="tk-docx-stat-pill">{t.replacePill(counts.replace)}</span>}
              {counts.insert > 0 && <span className="tk-docx-stat-pill">{t.insertPill(counts.insert)}</span>}
              {counts.delete > 0 && <span className="tk-docx-stat-pill">{t.deletePill(counts.delete)}</span>}
            </>
          )}
        </div>
        <div className="tk-docx-toolbar-actions">
          {!isControlledHtml && (
            <>
              <button
                type="button"
                data-testid={`${testId}-toggle-paginated`}
                className={`tk-docx-btn${paginated ? ' tk-docx-btn-active' : ''}`}
                onClick={() => handleTogglePaginated(!paginated)}
              >
                {paginated ? t.continuousView : t.paginatedView}
              </button>
              <button
                type="button"
                data-testid={`${testId}-toggle-revisions`}
                className={`tk-docx-btn${showRevisions ? ' tk-docx-btn-active' : ''}`}
                onClick={() => handleToggleRevisions(!showRevisions)}
              >
                {showRevisions ? t.hideRevisions : t.showRevisions}
              </button>
            </>
          )}
          {!isWide && changes.length > 0 && (
            <button
              type="button"
              data-testid={`${testId}-toggle-changes-btn`}
              className="tk-docx-btn"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? t.collapseChanges : t.changesListBtn(changes.length)}
            </button>
          )}
          {onExportCompareDocx && comparedBytes && (
            <button
              type="button"
              data-testid={`${testId}-export-btn`}
              className="tk-docx-btn tk-docx-btn-primary"
              onClick={() => onExportCompareDocx(comparedBytes)}
            >
              {t.exportCompareDocx}
            </button>
          )}
        </div>
      </div>

      {loading && !html && (
        <div className="tk-docx-loading" data-testid={`${testId}-loading`}>
          {loadingText}
        </div>
      )}

      {hasNoDiff && (
        <div className="tk-docx-no-diff" data-testid={`${testId}-no-diff`}>
          {noDiffText}
        </div>
      )}

      {hasOnlyNonTextRevisions && (
        <div className="tk-docx-no-diff" data-testid={`${testId}-non-text-diff`}>
          {t.nonTextRevisionsNotice(revisions.length)}
        </div>
      )}

      {html && (
        <div
          className={`tk-docx-compare-body${isWide ? '' : ' tk-docx-compare-body-narrow'}`}
        >
          <div className="tk-docx-compare-main">
            <DocxPreview
              ref={previewRef}
              html={html}
              fileName={fileName}
              showRevisions={showRevisions}
              paginated={paginated}
              locale={locale}
              onPaginateDocument={onPaginateDocument}
              testId={`${testId}-preview`}
            />
          </div>

          {isWide && changes.length > 0 && renderChangePanel('sidebar')}
        </div>
      )}

      {html && !isWide && changes.length > 0 && drawerOpen && renderChangePanel('drawer')}
    </div>
  );
}

export default DocxComparePreview;
