/**
 * DocxPreview — 支持原生修订、批注、分页切换与受控直渲的响应式 Word 预览组件
 *
 * 特点：
 * - 零可选 peer 依赖：Markdown 投影通过 `renderMarkdownView` 插槽注入；
 * - 支持本地二进制渲染（单例后台引擎）与受控 `html` 直渲双模式；
 * - 切换修订/定稿或分页复用同一实例，显隐批注不重建 iframe；
 * - 宽容器（>= 760px）右侧栏与窄容器抽屉均支持批注/修订切换与锚点双向定位。
 */

import * as React from 'react';
import { CommentPanel } from './CommentPanel';
import { getDocxEngineClient, invalidateDocxEngine } from './engine';
import { getDocxMessages } from './i18n';
import {
  buildIframeSrcDoc,
  findTextInDoc,
  highlightCommentInDoc,
  highlightRevisionInDoc,
  scrollElementIntoHostView,
  scrollToAnchorInDoc,
  scrollToPageInDoc,
  syncCommentTitles,
  syncIframeHeight,
} from './iframeUtils';
import { paginateDocxDocument, rescalePaginatedPages } from './pagination';
import { RevisionPanel } from './RevisionPanel';
import {
  DOCX_COMMENT_RENDER_MODE,
  DOCX_PAGINATION_MODE,
  DOCX_REVISION_PRESENTATION,
  type DocxCommentEntry,
  type DocxConversionOptions,
  type DocxLocale,
  type DocxPreviewHandle,
  type DocxPreviewProps,
  type DocxRevisionEntry,
  type DocxViewMode,
} from './types';

const WIDE_BREAKPOINT_PX = 760;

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

export const DocxPreview = React.forwardRef<DocxPreviewHandle, DocxPreviewProps>(
  function DocxPreview(
    {
      data = null,
      workerUrl = '',
      wasmBasePath = '',
      html: controlledHtml,
      revisions: controlledRevisions,
      comments: controlledComments,
      fileName: fileNameProp,
      showRevisions: controlledShowRevisions,
      onShowRevisionsChange,
      showComments: controlledShowComments,
      paginated: controlledPaginated,
      defaultPaginated,
      onPaginatedChange,
      viewMode: controlledViewMode,
      defaultViewMode = 'word',
      onViewModeChange,
      renderMarkdownView,
      onResolveRevisions,
      onPaginateDocument,
      loadingText: loadingTextProp,
      locale = 'zh',
      onNumPagesChange,
      onStatsChange,
      onRenderError,
      className = '',
      testId = 'docx-preview',
    },
    ref,
  ) {
    const t = getDocxMessages(locale);
    const fileName = fileNameProp ?? t.defaultFileName;
    const loadingText = loadingTextProp ?? t.loadingPreview;
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
    const iframeClickBoundRef = React.useRef<WeakSet<Document>>(new WeakSet());
    const iframeResizeObserverRef = React.useRef<ResizeObserver | null>(null);
    const renderSeqRef = React.useRef(0);
    const loadedDataRef = React.useRef<ArrayBuffer | Uint8Array | null>(null);

    const isControlledHtml = typeof controlledHtml === 'string';
    const hasPaginationFeature =
      controlledPaginated !== undefined ||
      defaultPaginated !== undefined ||
      onPaginatedChange !== undefined;

    const [retryTick, setRetryTick] = React.useState(0);
    const [containerWidth, setContainerWidth] = React.useState(0);
    const [internalShowRevisions, setInternalShowRevisions] = React.useState(true);
    const [internalShowComments, setInternalShowComments] = React.useState(true);
    const [internalPaginated, setInternalPaginated] = React.useState(Boolean(defaultPaginated));
    const [internalViewMode, setInternalViewMode] = React.useState<DocxViewMode>(defaultViewMode);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const [activePanelTab, setActivePanelTab] = React.useState<'comments' | 'revisions'>('comments');

    const [renderedHtml, setRenderedHtml] = React.useState('');
    const [renderedRevisions, setRenderedRevisions] = React.useState<DocxRevisionEntry[]>([]);
    const [renderedComments, setRenderedComments] = React.useState<DocxCommentEntry[]>([]);
    const [loading, setLoading] = React.useState(!isControlledHtml && Boolean(data));
    const [error, setError] = React.useState<string | null>(null);
    const [activeCommentId, setActiveCommentId] = React.useState<number | null>(null);
    const [activeRevisionId, setActiveRevisionId] = React.useState<string | null>(null);
    const [pageCount, setPageCount] = React.useState<number | null>(null);
    const [currentPage, setCurrentPage] = React.useState(1);

    const showRevisions = controlledShowRevisions ?? internalShowRevisions;
    const showComments = controlledShowComments ?? internalShowComments;
    const paginated = controlledPaginated ?? internalPaginated;
    const viewMode = renderMarkdownView ? (controlledViewMode ?? internalViewMode) : 'word';

    const html = isControlledHtml ? (controlledHtml ?? '') : renderedHtml;
    const revisions = isControlledHtml
      ? (controlledRevisions ?? [])
      : (controlledRevisions ?? renderedRevisions);
    const comments = isControlledHtml
      ? (controlledComments ?? [])
      : (controlledComments ?? renderedComments);

    const isWide = containerWidth >= WIDE_BREAKPOINT_PX;
    const hasComments = comments.length > 0;
    const hasRevisions = revisions.length > 0;
    const hasReviewMarks = hasRevisions || hasComments;
    const shouldStripTitle = !showComments || (isWide && hasComments);

    const showCommentPanel = hasComments && showComments;
    const showRevisionPanel = hasRevisions;
    const showSidePanel = showCommentPanel || showRevisionPanel;
    const effectiveTab: 'comments' | 'revisions' =
      showCommentPanel && showRevisionPanel
        ? activePanelTab
        : showCommentPanel
          ? 'comments'
          : 'revisions';

    const showToolbar =
      hasReviewMarks ||
      hasPaginationFeature ||
      Boolean(renderMarkdownView && html);

    const canToggleRevisions =
      hasRevisions &&
      (isControlledHtml
        ? Boolean(onShowRevisionsChange)
        : controlledShowRevisions === undefined || Boolean(onShowRevisionsChange));
    const canTogglePagination =
      hasPaginationFeature &&
      (!isControlledHtml ||
        controlledPaginated === undefined ||
        Boolean(onPaginatedChange));

    // 供 iframe 持久点击监听读取最新状态，避免闭包陈旧
    const isWideRef = React.useRef(isWide);
    const showCommentsRef = React.useRef(showComments);
    const commentsLengthRef = React.useRef(comments.length);
    const revisionsRef = React.useRef(revisions);
    const paginatedRef = React.useRef(paginated);
    const containerWidthRef = React.useRef(containerWidth);
    const onNumPagesChangeRef = React.useRef(onNumPagesChange);
    const onStatsChangeRef = React.useRef(onStatsChange);
    const onRenderErrorRef = React.useRef(onRenderError);
    const onPaginateDocumentRef = React.useRef(onPaginateDocument);
    const localeRef = React.useRef(locale);
    isWideRef.current = isWide;
    showCommentsRef.current = showComments;
    commentsLengthRef.current = comments.length;
    revisionsRef.current = revisions;
    paginatedRef.current = paginated;
    containerWidthRef.current = containerWidth;
    onNumPagesChangeRef.current = onNumPagesChange;
    onStatsChangeRef.current = onStatsChange;
    onRenderErrorRef.current = onRenderError;
    onPaginateDocumentRef.current = onPaginateDocument;
    localeRef.current = locale;

    // 观测外层非缩放容器宽度（避开外层 CSS zoom 与 w-fit 塌陷）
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

    React.useEffect(() => {
      return () => {
        iframeResizeObserverRef.current?.disconnect();
        iframeResizeObserverRef.current = null;
      };
    }, []);

    // 受控 HTML 变化时上报统计并清理本地状态
    React.useEffect(() => {
      if (!isControlledHtml) return;
      renderSeqRef.current += 1;
      loadedDataRef.current = null;
      setLoading(false);
      setError(null);
      setActiveCommentId(null);
      setActiveRevisionId(null);
      onStatsChangeRef.current?.({
        revisionsCount: revisions.length,
        commentsCount: comments.length,
        hasReviewMarks: revisions.length > 0 || comments.length > 0,
      });
    }, [isControlledHtml, controlledHtml, revisions.length, comments.length]);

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
        setRenderedHtml('');
        setRenderedRevisions([]);
        setRenderedComments([]);
        setPageCount(null);
        setCurrentPage(1);
        setActiveCommentId(null);
        setActiveRevisionId(null);
        setDrawerOpen(false);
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
          const normalized = err instanceof Error ? err : new Error(t.renderFailed);
          const safeMsg = /wasm|worker|docxodus/i.test(normalized.message)
            ? t.renderFailed
            : normalized.message || t.renderFailed;
          setError(safeMsg);
          setLoading(false);
          onRenderErrorRef.current?.(normalized);
        }
      })();

      return () => {
        controller.abort();
      };
    }, [isControlledHtml, data, workerUrl, wasmBasePath, showRevisions, paginated, locale, retryTick]);

    // 批注显隐切换仅操作 iframe class 与 title（绝不重建 srcDoc）
    React.useEffect(() => {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (!iframe || !doc) return;
      doc.documentElement?.classList.toggle('tk-docx-hide-comments', !showComments);
      syncCommentTitles(doc, shouldStripTitle);
      syncIframeHeight(iframe);
    }, [showComments, shouldStripTitle]);

    // 宽窄或容器宽度变化后重算分页缩放与 iframe 高度，避免文字回流截断或底部空白
    React.useEffect(() => {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc && viewMode === 'word') {
        if (paginated) {
          rescalePaginatedPages(doc, iframe.clientWidth || containerWidth || undefined);
        }
        syncIframeHeight(iframe);
      }
    }, [containerWidth, isWide, viewMode, paginated]);

    const handleIframeLoad = React.useCallback(() => {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (!iframe || !doc) return;

      if (paginatedRef.current) {
        const staging = doc.getElementById('pagination-staging');
        const container = doc.getElementById('pagination-container');
        let resolvedTotal: number | null = null;
        if (onPaginateDocumentRef.current && staging && container) {
          const hookedCount = onPaginateDocumentRef.current(doc, container, staging);
          if (container.children.length > 0) {
            doc.documentElement?.classList.add('tk-docx-paginated');
            resolvedTotal =
              typeof hookedCount === 'number' && hookedCount > 0
                ? hookedCount
                : container.children.length;
          }
        }
        if (resolvedTotal === null) {
          const res = paginateDocxDocument(doc, {
            viewportWidthPx: iframe.clientWidth || containerWidthRef.current || undefined,
            locale: localeRef.current,
          });
          resolvedTotal = res.totalPages;
        }
        setPageCount(resolvedTotal);
        setCurrentPage(1);
        onNumPagesChangeRef.current?.(resolvedTotal);
      } else {
        setPageCount(null);
        setCurrentPage(1);
        onNumPagesChangeRef.current?.(null);
      }

      syncIframeHeight(iframe);
      doc.documentElement?.classList.toggle('tk-docx-hide-comments', !showCommentsRef.current);
      syncCommentTitles(
        doc,
        !showCommentsRef.current || (isWideRef.current && commentsLengthRef.current > 0),
      );

      iframeResizeObserverRef.current?.disconnect();
      if (typeof ResizeObserver !== 'undefined' && doc.body) {
        const ro = new ResizeObserver(() => {
          if (paginatedRef.current) {
            rescalePaginatedPages(doc, iframe.clientWidth || containerWidthRef.current || undefined);
          }
          syncIframeHeight(iframe);
        });
        ro.observe(doc.body);
        iframeResizeObserverRef.current = ro;
      }

      if (iframeClickBoundRef.current.has(doc)) return;
      iframeClickBoundRef.current.add(doc);

      doc.addEventListener('click', (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        if (!target) return;

        // 拦截外链与文档内锚点，避免污染宿主路由
        const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
        if (anchor) {
          const href = (anchor.getAttribute('href') || '').trim();
          event.preventDefault();
          if (!href || href.toLowerCase().startsWith('javascript:')) return;
          if (href.startsWith('#')) {
            const targetId = href.slice(1);
            const anchorTarget = targetId ? doc.getElementById(targetId) : null;
            if (anchorTarget) scrollElementIntoHostView(iframe, anchorTarget);
            return;
          }
          if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) {
            window.open(href, '_blank', 'noopener,noreferrer');
          }
          return;
        }

        // 隐藏批注态禁用点击高亮与侧栏联动
        if (!showCommentsRef.current) return;

        const highlight = target.closest('[data-comment-id]') as HTMLElement | null;
        let parsedId = Number.NaN;
        if (highlight) {
          const rawId = highlight.getAttribute('data-comment-id');
          parsedId = rawId ? Number.parseInt(rawId, 10) : Number.NaN;
        } else {
          const marker = target.closest('a.comment-marker[id^="comment-ref-"]') as HTMLElement | null;
          const match = marker?.id.match(/^comment-ref-(\d+)$/);
          if (match) {
            parsedId = Number.parseInt(match[1], 10);
          }
        }
        if (Number.isFinite(parsedId)) {
          setActiveCommentId(parsedId);
          setActivePanelTab('comments');
          highlightCommentInDoc(iframe, doc, parsedId);
          if (!isWideRef.current) setDrawerOpen(true);
        }
      });
    }, []);

    React.useImperativeHandle(ref, () => ({
      scrollToText(needle: string): boolean {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        return iframe && doc ? findTextInDoc(iframe, doc, needle) : false;
      },
      scrollToComment(commentId: number): boolean {
        if (!showCommentsRef.current) return false;
        setActiveCommentId(commentId);
        setActivePanelTab('comments');
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        return iframe && doc ? highlightCommentInDoc(iframe, doc, commentId) : false;
      },
      scrollToAnchor(anchorId: string, fallbackText?: string): boolean {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        return iframe && doc ? scrollToAnchorInDoc(iframe, doc, anchorId, fallbackText) : false;
      },
      scrollToRevision(
        revision: string | Pick<DocxRevisionEntry, 'id' | 'anchorId' | 'text'>,
      ): boolean {
        const entry =
          typeof revision === 'string'
            ? revisionsRef.current.find((r) => r.id === revision)
            : revision;
        if (!entry) return false;
        setActiveRevisionId(entry.id);
        setActivePanelTab('revisions');
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        return iframe && doc ? highlightRevisionInDoc(iframe, doc, entry) : false;
      },
      scrollToPage(pageNumber: number): boolean {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        if (!iframe || !doc || !paginatedRef.current) return false;
        const ok = scrollToPageInDoc(iframe, doc, pageNumber);
        if (ok) setCurrentPage(Math.floor(pageNumber));
        return ok;
      },
    }));

    const handleGoToPage = (nextPage: number) => {
      if (!pageCount || nextPage < 1 || nextPage > pageCount) return;
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc) scrollToPageInDoc(iframe, doc, nextPage);
      setCurrentPage(nextPage);
    };

    const handleSelectComment = (commentId: number) => {
      setActiveCommentId(commentId);
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc) highlightCommentInDoc(iframe, doc, commentId);
    };

    const handleSelectRevision = (rev: DocxRevisionEntry) => {
      setActiveRevisionId(rev.id);
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc) highlightRevisionInDoc(iframe, doc, rev);
    };

    const handleToggleRevisions = () => {
      const next = !showRevisions;
      if (controlledShowRevisions === undefined) setInternalShowRevisions(next);
      onShowRevisionsChange?.(next);
    };

    const handleTogglePaginated = () => {
      const next = !paginated;
      if (controlledPaginated === undefined) setInternalPaginated(next);
      onPaginatedChange?.(next);
    };

    const handleSwitchViewMode = (mode: DocxViewMode) => {
      if (controlledViewMode === undefined) setInternalViewMode(mode);
      onViewModeChange?.(mode);
    };

    const handleRetry = () => {
      loadedDataRef.current = null;
      if (workerUrl && wasmBasePath) invalidateDocxEngine(workerUrl, wasmBasePath);
      setRetryTick((t) => t + 1);
    };

    // srcDoc 仅依赖 html、paginated 与 locale，确保切换 showComments 不触发 iframe 重载
    const srcDoc = React.useMemo(
      () => (html ? buildIframeSrcDoc(html, paginated, locale) : ''),
      [html, paginated, locale],
    );

    const renderSidePanelContent = (variant: 'sidebar' | 'drawer') => {
      if (showCommentPanel && !showRevisionPanel) {
        return (
          <CommentPanel
            variant={variant}
            comments={comments}
            activeCommentId={activeCommentId}
            onSelectComment={handleSelectComment}
            locale={locale}
          />
        );
      }
      if (!showCommentPanel && showRevisionPanel) {
        return (
          <RevisionPanel
            variant={variant}
            revisions={revisions}
            activeRevisionId={activeRevisionId}
            onSelectRevision={handleSelectRevision}
            onResolveRevisions={onResolveRevisions}
            locale={locale}
          />
        );
      }
      const isSidebar = variant === 'sidebar';
      const Wrapper = isSidebar ? 'aside' : 'section';
      return (
        <Wrapper
          className={isSidebar ? 'tk-docx-comments-sidebar' : 'tk-docx-comments-drawer'}
          data-testid={
            effectiveTab === 'comments'
              ? isSidebar
                ? 'docx-comments-sidebar'
                : 'docx-comments-drawer'
              : isSidebar
                ? 'docx-revisions-sidebar'
                : 'docx-revisions-drawer'
          }
        >
          <div className="tk-docx-panel-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'comments'}
              data-testid="docx-panel-tab-comments"
              className={`tk-docx-panel-tab${effectiveTab === 'comments' ? ' tk-docx-panel-tab-active' : ''}`}
              onClick={() => setActivePanelTab('comments')}
            >
              {t.commentsTab(comments.length)}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'revisions'}
              data-testid="docx-panel-tab-revisions"
              className={`tk-docx-panel-tab${effectiveTab === 'revisions' ? ' tk-docx-panel-tab-active' : ''}`}
              onClick={() => setActivePanelTab('revisions')}
            >
              {t.revisionsTab(revisions.length)}
            </button>
          </div>
          {effectiveTab === 'comments' ? (
            <CommentPanel
              variant={variant}
              comments={comments}
              activeCommentId={activeCommentId}
              onSelectComment={handleSelectComment}
              embedded
              locale={locale}
            />
          ) : (
            <RevisionPanel
              variant={variant}
              revisions={revisions}
              activeRevisionId={activeRevisionId}
              onSelectRevision={handleSelectRevision}
              onResolveRevisions={onResolveRevisions}
              embedded
              locale={locale}
            />
          )}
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

    if (!html && !data && !loading) {
      return (
        <div
          ref={rootRef}
          data-testid={`${testId}-empty`}
          className={`tk-docx-root tk-docx-state ${className}`.trim()}
        >
          <p className="tk-docx-error-text">{t.emptyPreview}</p>
        </div>
      );
    }

    const narrowDrawerButtonLabel = drawerOpen
      ? showCommentPanel
        ? t.collapseComments
        : t.collapseRevisions
      : showCommentPanel && showRevisionPanel
        ? t.commentsAndRevisions
        : showCommentPanel
          ? t.commentsListBtn
          : t.revisionsListBtn;

    return (
      <div
        ref={rootRef}
        data-testid={testId}
        className={`tk-docx-root ${className}`.trim()}
      >
        {showToolbar && (
          <div className="tk-docx-toolbar" data-testid="docx-review-toolbar">
            <div className="tk-docx-toolbar-stats">
              {hasRevisions && (
                <span className="tk-docx-stat-pill">{t.revisionsStat(revisions.length)}</span>
              )}
              {hasComments && (
                <span className="tk-docx-stat-pill">{t.commentsStat(comments.length)}</span>
              )}
              {paginated && pageCount && pageCount > 0 && viewMode === 'word' && (
                <span className="tk-docx-stat-pill" data-testid="docx-page-indicator">
                  {t.pageIndicator(currentPage, pageCount)}
                </span>
              )}
            </div>
            <div className="tk-docx-toolbar-actions">
              {paginated && pageCount && pageCount > 1 && viewMode === 'word' && (
                <>
                  <button
                    type="button"
                    data-testid="docx-prev-page-btn"
                    className="tk-docx-btn"
                    disabled={currentPage <= 1}
                    onClick={() => handleGoToPage(currentPage - 1)}
                  >
                    {t.prevPage}
                  </button>
                  <button
                    type="button"
                    data-testid="docx-next-page-btn"
                    className="tk-docx-btn"
                    disabled={currentPage >= pageCount}
                    onClick={() => handleGoToPage(currentPage + 1)}
                  >
                    {t.nextPage}
                  </button>
                </>
              )}
              {renderMarkdownView && html && (
                <>
                  <button
                    type="button"
                    data-testid="docx-view-mode-word"
                    className={`tk-docx-btn${viewMode === 'word' ? ' tk-docx-btn-active' : ''}`}
                    onClick={() => handleSwitchViewMode('word')}
                  >
                    {t.viewWord}
                  </button>
                  <button
                    type="button"
                    data-testid="docx-view-mode-markdown"
                    className={`tk-docx-btn${viewMode === 'markdown' ? ' tk-docx-btn-active' : ''}`}
                    onClick={() => handleSwitchViewMode('markdown')}
                  >
                    {t.viewMarkdown}
                  </button>
                </>
              )}
              {canTogglePagination && viewMode === 'word' && (
                <button
                  type="button"
                  data-testid="docx-toggle-pagination"
                  className={`tk-docx-btn${paginated ? ' tk-docx-btn-active' : ''}`}
                  onClick={handleTogglePaginated}
                >
                  {paginated ? t.continuousView : t.paginatedView}
                </button>
              )}
              {canToggleRevisions && (
                <button
                  type="button"
                  data-testid="docx-toggle-revisions"
                  className={`tk-docx-btn${showRevisions ? ' tk-docx-btn-active' : ''}`}
                  onClick={handleToggleRevisions}
                >
                  {showRevisions ? t.hideRevisions : t.showRevisions}
                </button>
              )}
              {hasComments && controlledShowComments === undefined && (
                <button
                  type="button"
                  data-testid="docx-toggle-comments"
                  className={`tk-docx-btn${showComments ? ' tk-docx-btn-active' : ''}`}
                  onClick={() => setInternalShowComments((v) => !v)}
                >
                  {showComments ? t.hideComments : t.showComments}
                </button>
              )}
              {!isWide && showSidePanel && (
                <button
                  type="button"
                  data-testid="docx-expand-comments-btn"
                  className="tk-docx-btn"
                  onClick={() => setDrawerOpen((v) => !v)}
                >
                  {narrowDrawerButtonLabel}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="tk-docx-body">
          <div className="tk-docx-paper-pane">
            {loading && (
              <div className="tk-docx-loading" data-testid={`${testId}-loading`}>
                {loadingText}
              </div>
            )}
            {html && viewMode === 'markdown' && renderMarkdownView ? (
              <div data-testid={`${testId}-markdown-view`}>{renderMarkdownView(html)}</div>
            ) : (
              html && (
                <iframe
                  ref={iframeRef}
                  data-testid={`${testId}-iframe`}
                  title={fileName}
                  sandbox="allow-same-origin"
                  srcDoc={srcDoc}
                  onLoad={handleIframeLoad}
                  className={`tk-docx-iframe${loading ? ' tk-docx-iframe-dimmed' : ''}`}
                />
              )
            )}
          </div>

          {isWide && showSidePanel && renderSidePanelContent('sidebar')}
        </div>

        {!isWide && showSidePanel && drawerOpen && renderSidePanelContent('drawer')}
      </div>
    );
  },
);

export default DocxPreview;
