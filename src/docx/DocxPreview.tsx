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
import { DocxSidePanel } from './DocxSidePanel';
import { DocxToolbar } from './DocxToolbar';
import { DOCX_WIDE_BREAKPOINT_PX, useContainerWidth } from './hooks';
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
import { buildDocxConversionOptions, useDocxRenderPipeline } from './useDocxRenderPipeline';
import type {
  DocxPreviewHandle,
  DocxPreviewProps,
  DocxRevisionEntry,
  DocxViewMode,
} from './types';

export { buildDocxConversionOptions };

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
      showToolbar = true,
      showReviewStats = false,
      showPageNavigation = true,
      showPaginationToggle = true,
      showViewModeToggle = true,
      showRevisionToggle = true,
      showCommentToggle = true,
      showSidePanelToggle = true,
      showRevisions: controlledShowRevisions,
      onShowRevisionsChange,
      showComments: controlledShowComments,
      paginated: controlledPaginated,
      defaultPaginated: defaultPaginatedProp,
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

    const defaultPaginated = defaultPaginatedProp ?? false;
    const isControlledHtml = typeof controlledHtml === 'string';
    const hasPaginationFeature =
      controlledPaginated !== undefined ||
      defaultPaginatedProp !== undefined ||
      onPaginatedChange !== undefined;

    const containerWidth = useContainerWidth(rootRef);
    const [internalShowRevisions, setInternalShowRevisions] = React.useState(true);
    const [internalShowComments, setInternalShowComments] = React.useState(true);
    const [internalPaginated, setInternalPaginated] = React.useState(defaultPaginated);
    const [internalViewMode, setInternalViewMode] = React.useState<DocxViewMode>(defaultViewMode);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const [activePanelTab, setActivePanelTab] = React.useState<'comments' | 'revisions'>('comments');
    const [activeCommentId, setActiveCommentId] = React.useState<number | null>(null);
    const [activeRevisionId, setActiveRevisionId] = React.useState<string | null>(null);
    const [pageCount, setPageCount] = React.useState<number | null>(null);
    const [currentPage, setCurrentPage] = React.useState(1);

    const showRevisions = controlledShowRevisions ?? internalShowRevisions;
    const showComments = controlledShowComments ?? internalShowComments;
    const paginated = controlledPaginated ?? internalPaginated;
    const viewMode = renderMarkdownView ? (controlledViewMode ?? internalViewMode) : 'word';

    const onNumPagesChangeRef = React.useRef(onNumPagesChange);
    const onStatsChangeRef = React.useRef(onStatsChange);
    const onRenderErrorRef = React.useRef(onRenderError);
    const onPaginateDocumentRef = React.useRef(onPaginateDocument);
    onNumPagesChangeRef.current = onNumPagesChange;
    onStatsChangeRef.current = onStatsChange;
    onRenderErrorRef.current = onRenderError;
    onPaginateDocumentRef.current = onPaginateDocument;

    const resetSelectionAndPages = React.useCallback(() => {
      setPageCount(null);
      setCurrentPage(1);
      setActiveCommentId(null);
      setActiveRevisionId(null);
      setDrawerOpen(false);
    }, []);

    const { html, revisions, comments, loading, error, handleRetry } = useDocxRenderPipeline({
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
      onNewDocumentReset: resetSelectionAndPages,
    });

    const isWide = containerWidth >= DOCX_WIDE_BREAKPOINT_PX;
    const hasComments = comments.length > 0;
    const hasRevisions = revisions.length > 0;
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
    const localeRef = React.useRef(locale);
    isWideRef.current = isWide;
    showCommentsRef.current = showComments;
    commentsLengthRef.current = comments.length;
    revisionsRef.current = revisions;
    paginatedRef.current = paginated;
    containerWidthRef.current = containerWidth;
    localeRef.current = locale;

    React.useEffect(() => {
      return () => {
        iframeResizeObserverRef.current?.disconnect();
        iframeResizeObserverRef.current = null;
      };
    }, []);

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
        if (!iframe || !doc) return false;
        const ok = scrollToPageInDoc(iframe, doc, pageNumber);
        if (ok) setCurrentPage(Math.floor(pageNumber));
        return ok;
      },
    }));

    const handleSelectComment = React.useCallback((commentId: number) => {
      setActiveCommentId(commentId);
      setActivePanelTab('comments');
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc) highlightCommentInDoc(iframe, doc, commentId);
    }, []);

    const handleSelectRevision = React.useCallback((revision: DocxRevisionEntry) => {
      setActiveRevisionId(revision.id);
      setActivePanelTab('revisions');
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc) highlightRevisionInDoc(iframe, doc, revision);
    }, []);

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

    const handleGoToPage = (nextPage: number) => {
      if (!pageCount) return;
      const clamped = Math.max(1, Math.min(pageCount, nextPage));
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (iframe && doc && scrollToPageInDoc(iframe, doc, clamped)) {
        setCurrentPage(clamped);
      }
    };

    // srcDoc 仅依赖 html / paginated / locale（显隐批注切换不重建 iframe）
    const srcDoc = React.useMemo(
      () => (html ? buildIframeSrcDoc(html, paginated, locale) : ''),
      [html, paginated, locale],
    );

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
          <DocxToolbar
            locale={locale}
            hasRevisions={hasRevisions}
            revisionsCount={revisions.length}
            hasComments={hasComments}
            commentsCount={comments.length}
            paginated={paginated}
            pageCount={pageCount}
            currentPage={currentPage}
            viewMode={viewMode}
            hasHtml={Boolean(html)}
            hasMarkdownSlot={Boolean(renderMarkdownView)}
            showReviewStats={showReviewStats}
            showPageNavigation={showPageNavigation}
            showPaginationToggle={showPaginationToggle}
            showViewModeToggle={showViewModeToggle}
            showRevisionToggle={showRevisionToggle}
            showCommentToggle={showCommentToggle}
            showSidePanelToggle={showSidePanelToggle}
            canTogglePagination={canTogglePagination}
            canToggleRevisions={canToggleRevisions}
            showRevisions={showRevisions}
            canToggleComments={controlledShowComments === undefined}
            showComments={showComments}
            isWide={isWide}
            showSidePanel={showSidePanel}
            drawerOpen={drawerOpen}
            narrowDrawerButtonLabel={narrowDrawerButtonLabel}
            onGoToPage={handleGoToPage}
            onSwitchViewMode={handleSwitchViewMode}
            onTogglePaginated={handleTogglePaginated}
            onToggleRevisions={handleToggleRevisions}
            onToggleComments={() => setInternalShowComments((v) => !v)}
            onToggleDrawer={() => setDrawerOpen((v) => !v)}
          />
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

          {isWide && showSidePanel && (
            <DocxSidePanel
              variant="sidebar"
              locale={locale}
              showCommentPanel={showCommentPanel}
              showRevisionPanel={showRevisionPanel}
              effectiveTab={effectiveTab}
              onTabChange={setActivePanelTab}
              comments={comments}
              revisions={revisions}
              activeCommentId={activeCommentId}
              activeRevisionId={activeRevisionId}
              onSelectComment={handleSelectComment}
              onSelectRevision={handleSelectRevision}
              onResolveRevisions={onResolveRevisions}
            />
          )}
        </div>

        {!isWide && showSidePanel && drawerOpen && (
          <DocxSidePanel
            variant="drawer"
            locale={locale}
            showCommentPanel={showCommentPanel}
            showRevisionPanel={showRevisionPanel}
            effectiveTab={effectiveTab}
            onTabChange={setActivePanelTab}
            comments={comments}
            revisions={revisions}
            activeCommentId={activeCommentId}
            activeRevisionId={activeRevisionId}
            onSelectComment={handleSelectComment}
            onSelectRevision={handleSelectRevision}
            onResolveRevisions={onResolveRevisions}
          />
        )}
      </div>
    );
  },
);

export default DocxPreview;
