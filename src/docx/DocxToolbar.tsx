/**
 * DocxToolbar — DocxPreview 顶部审阅与分页工具栏（无实际可见项时不渲染，杜绝空条）
 */

import * as React from 'react';
import { getDocxMessages } from './i18n';
import type { DocxLocale, DocxViewMode } from './types';

export interface DocxToolbarProps {
  locale: DocxLocale;
  hasRevisions: boolean;
  revisionsCount: number;
  hasComments: boolean;
  commentsCount: number;
  paginated: boolean;
  pageCount: number | null;
  currentPage: number;
  viewMode: DocxViewMode;
  hasHtml: boolean;
  hasMarkdownSlot: boolean;
  showReviewStats: boolean;
  showPageNavigation: boolean;
  showPaginationToggle: boolean;
  showViewModeToggle: boolean;
  showRevisionToggle: boolean;
  showCommentToggle: boolean;
  showSidePanelToggle: boolean;
  canTogglePagination: boolean;
  canToggleRevisions: boolean;
  showRevisions: boolean;
  canToggleComments: boolean;
  showComments: boolean;
  isWide: boolean;
  showSidePanel: boolean;
  drawerOpen: boolean;
  narrowDrawerButtonLabel: string;
  onGoToPage: (page: number) => void;
  onSwitchViewMode: (mode: DocxViewMode) => void;
  onTogglePaginated: () => void;
  onToggleRevisions: () => void;
  onToggleComments: () => void;
  onToggleDrawer: () => void;
}

export function DocxToolbar({
  locale,
  hasRevisions,
  revisionsCount,
  hasComments,
  commentsCount,
  paginated,
  pageCount,
  currentPage,
  viewMode,
  hasHtml,
  hasMarkdownSlot,
  showReviewStats,
  showPageNavigation,
  showPaginationToggle,
  showViewModeToggle,
  showRevisionToggle,
  showCommentToggle,
  showSidePanelToggle,
  canTogglePagination,
  canToggleRevisions,
  showRevisions,
  canToggleComments,
  showComments,
  isWide,
  showSidePanel,
  narrowDrawerButtonLabel,
  onGoToPage,
  onSwitchViewMode,
  onTogglePaginated,
  onToggleRevisions,
  onToggleComments,
  onToggleDrawer,
}: DocxToolbarProps) {
  const t = getDocxMessages(locale);

  const hasStatsRevisions = Boolean(showReviewStats && hasRevisions);
  const hasStatsComments = Boolean(showReviewStats && hasComments);
  const hasPageIndicator = Boolean(
    showPageNavigation && paginated && pageCount && pageCount > 0 && viewMode === 'word',
  );
  const hasPageNav = Boolean(
    showPageNavigation && paginated && pageCount && pageCount > 1 && viewMode === 'word',
  );
  const hasViewSwitch = Boolean(showViewModeToggle && hasMarkdownSlot && hasHtml);
  const hasPaginationBtn = Boolean(
    showPaginationToggle && hasHtml && canTogglePagination && viewMode === 'word',
  );
  const hasRevisionToggleBtn = Boolean(showRevisionToggle && canToggleRevisions);
  const hasCommentsToggleBtn = Boolean(showCommentToggle && hasComments && canToggleComments);
  const hasNarrowDrawerBtn = Boolean(showSidePanelToggle && !isWide && showSidePanel);

  const hasAnyStats = hasStatsRevisions || hasStatsComments || hasPageIndicator;
  const hasAnyActions =
    hasPageNav ||
    hasViewSwitch ||
    hasPaginationBtn ||
    hasRevisionToggleBtn ||
    hasCommentsToggleBtn ||
    hasNarrowDrawerBtn;

  // 严格按实际可见控件或统计决定是否渲染工具栏，杜绝出现空条
  if (!hasAnyStats && !hasAnyActions) return null;

  return (
    <div className="tk-docx-toolbar" data-testid="docx-review-toolbar">
      {hasAnyStats && (
        <div className="tk-docx-toolbar-stats">
          {hasStatsRevisions && (
            <span className="tk-docx-stat-pill">{t.revisionsStat(revisionsCount)}</span>
          )}
          {hasStatsComments && (
            <span className="tk-docx-stat-pill">{t.commentsStat(commentsCount)}</span>
          )}
          {hasPageIndicator && pageCount && (
            <span className="tk-docx-stat-pill" data-testid="docx-page-indicator">
              {t.pageIndicator(currentPage, pageCount)}
            </span>
          )}
        </div>
      )}
      {hasAnyActions && (
        <div className="tk-docx-toolbar-actions">
        {hasPageNav && pageCount && (
          <>
            <button
              type="button"
              data-testid="docx-prev-page-btn"
              className="tk-docx-btn"
              disabled={currentPage <= 1}
              onClick={() => onGoToPage(currentPage - 1)}
            >
              {t.prevPage}
            </button>
            <button
              type="button"
              data-testid="docx-next-page-btn"
              className="tk-docx-btn"
              disabled={currentPage >= pageCount}
              onClick={() => onGoToPage(currentPage + 1)}
            >
              {t.nextPage}
            </button>
          </>
        )}
        {hasViewSwitch && (
          <>
            <button
              type="button"
              data-testid="docx-view-mode-word"
              className={`tk-docx-btn${viewMode === 'word' ? ' tk-docx-btn-active' : ''}`}
              onClick={() => onSwitchViewMode('word')}
            >
              {t.viewWord}
            </button>
            <button
              type="button"
              data-testid="docx-view-mode-markdown"
              className={`tk-docx-btn${viewMode === 'markdown' ? ' tk-docx-btn-active' : ''}`}
              onClick={() => onSwitchViewMode('markdown')}
            >
              {t.viewMarkdown}
            </button>
          </>
        )}
        {hasPaginationBtn && (
          <button
            type="button"
            data-testid="docx-toggle-pagination"
            className={`tk-docx-btn${paginated ? ' tk-docx-btn-active' : ''}`}
            onClick={onTogglePaginated}
          >
            {paginated ? t.continuousView : t.paginatedView}
          </button>
        )}
        {hasRevisionToggleBtn && (
          <button
            type="button"
            data-testid="docx-toggle-revisions"
            className={`tk-docx-btn${showRevisions ? ' tk-docx-btn-active' : ''}`}
            onClick={onToggleRevisions}
          >
            {showRevisions ? t.hideRevisions : t.showRevisions}
          </button>
        )}
        {hasCommentsToggleBtn && (
          <button
            type="button"
            data-testid="docx-toggle-comments"
            className={`tk-docx-btn${showComments ? ' tk-docx-btn-active' : ''}`}
            onClick={onToggleComments}
          >
            {showComments ? t.hideComments : t.showComments}
          </button>
        )}
        {hasNarrowDrawerBtn && (
          <button
            type="button"
            data-testid="docx-expand-comments-btn"
            className="tk-docx-btn"
            onClick={onToggleDrawer}
          >
            {narrowDrawerButtonLabel}
          </button>
        )}
        </div>
      )}
    </div>
  );
}
