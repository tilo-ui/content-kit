/**
 * RevisionPanel — 修订列表、审阅人筛选与可选操作回调面板（宽屏侧栏 / 窄屏抽屉 / 嵌入式 Tab 共用）
 */

import * as React from 'react';
import { formatChineseDate } from './CommentPanel';
import { getDocxMessages } from './i18n';
import type { DocxLocale, DocxRevisionAction, DocxRevisionEntry } from './types';

export interface RevisionPanelProps {
  variant: 'sidebar' | 'drawer';
  revisions: DocxRevisionEntry[];
  activeRevisionId: string | null;
  onSelectRevision: (revision: DocxRevisionEntry) => void;
  onResolveRevisions?: (revisionIds: string[], action: DocxRevisionAction) => void;
  embedded?: boolean;
  locale?: DocxLocale;
}

export function RevisionPanel({
  variant,
  revisions,
  activeRevisionId,
  onSelectRevision,
  onResolveRevisions,
  embedded = false,
  locale = 'zh',
}: RevisionPanelProps) {
  const t = getDocxMessages(locale);
  const [authorFilter, setAuthorFilter] = React.useState('');
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  const authorCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const rev of revisions) {
      const author = rev.author || t.defaultReviewer;
      map.set(author, (map.get(author) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [revisions, t.defaultReviewer]);

  const filtered = React.useMemo(
    () =>
      authorFilter
        ? revisions.filter((rev) => (rev.author || t.defaultReviewer) === authorFilter)
        : revisions,
    [revisions, authorFilter, t.defaultReviewer],
  );

  React.useEffect(() => {
    const valid = new Set(revisions.map((r) => r.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [revisions]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (filtered.length === 0) return;
    const allFilteredSelected = filtered.every((r) => selectedIds.includes(r.id));
    setSelectedIds(allFilteredSelected ? [] : filtered.map((r) => r.id));
  };

  const handleResolve = (action: DocxRevisionAction) => {
    if (!onResolveRevisions || selectedIds.length === 0) return;
    onResolveRevisions(selectedIds, action);
    setSelectedIds([]);
  };

  const isSidebar = variant === 'sidebar';
  const Wrapper = embedded ? 'div' : isSidebar ? 'aside' : 'section';
  const wrapperClass = embedded
    ? 'tk-docx-panel-embedded'
    : isSidebar
      ? 'tk-docx-comments-sidebar'
      : 'tk-docx-comments-drawer';
  const testId = embedded
    ? 'docx-revisions-panel'
    : isSidebar
      ? 'docx-revisions-sidebar'
      : 'docx-revisions-drawer';

  return (
    <Wrapper className={wrapperClass} data-testid={testId}>
      {!embedded && (
        <div className="tk-docx-comments-title">
          {isSidebar
            ? t.revisionsSidebarTitle(revisions.length)
            : t.revisionsDrawerTitle(revisions.length)}
        </div>
      )}

      <div className="tk-docx-revision-controls">
        <select
          data-testid="docx-revision-author-filter"
          className="tk-docx-select"
          value={authorFilter}
          onChange={(e) => setAuthorFilter(e.target.value)}
        >
          <option value="">{t.allReviewers}</option>
          {authorCounts.map(([author, count]) => (
            <option key={author} value={author}>
              {t.reviewerOption(author, count)}
            </option>
          ))}
        </select>

        {onResolveRevisions && (
          <div className="tk-docx-revision-batch">
            <button
              type="button"
              data-testid="docx-revision-select-all"
              className="tk-docx-btn"
              onClick={toggleSelectAll}
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              data-testid="docx-revision-accept-btn"
              className="tk-docx-btn tk-docx-btn-accept"
              disabled={selectedIds.length === 0}
              onClick={() => handleResolve('accept')}
            >
              {t.acceptSelected}
            </button>
            <button
              type="button"
              data-testid="docx-revision-reject-btn"
              className="tk-docx-btn tk-docx-btn-reject"
              disabled={selectedIds.length === 0}
              onClick={() => handleResolve('reject')}
            >
              {t.rejectSelected}
            </button>
          </div>
        )}
      </div>

      <div className="tk-docx-comments-list">
        {filtered.length === 0 ? (
          <div className="tk-docx-empty-inline">{t.noMatchingRevisions}</div>
        ) : (
          filtered.map((rev) => {
            const isActive = activeRevisionId === rev.id;
            const typeLabel = t.revisionTypes[rev.type] || rev.type;
            const badgeClass =
              rev.type === 'delete'
                ? 'tk-docx-rev-badge-del'
                : rev.type === 'insert'
                  ? 'tk-docx-rev-badge-ins'
                  : 'tk-docx-rev-badge-other';

            return (
              <div
                key={rev.id}
                role="button"
                tabIndex={0}
                data-testid={`docx-revision-card-${rev.id}`}
                data-active={isActive ? 'true' : 'false'}
                className={`tk-docx-comment-card tk-docx-revision-card${isActive ? ' tk-docx-comment-card-active' : ''}`}
                onClick={() => onSelectRevision(rev)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRevision(rev);
                  }
                }}
              >
                <div className="tk-docx-comment-header">
                  {onResolveRevisions && (
                    <input
                      type="checkbox"
                      data-testid={`docx-revision-check-${rev.id}`}
                      checked={selectedIds.includes(rev.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleId(rev.id)}
                    />
                  )}
                  <span className={`tk-docx-rev-badge ${badgeClass}`}>{typeLabel}</span>
                  <span className="tk-docx-comment-author">{rev.author || t.defaultReviewer}</span>
                  {rev.date && (
                    <span className="tk-docx-comment-date">{formatChineseDate(rev.date)}</span>
                  )}
                </div>
                <div className="tk-docx-comment-text">{rev.text || t.formatOrStructureFallback}</div>
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}
