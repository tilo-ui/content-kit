/**
 * DocxSidePanel — DocxPreview 宽屏右侧栏与窄屏抽屉（支持单/双 Tab 批注与修订切换）
 */

import * as React from 'react';
import { CommentPanel } from './CommentPanel';
import { getDocxMessages } from './i18n';
import { RevisionPanel } from './RevisionPanel';
import type {
  DocxCommentEntry,
  DocxLocale,
  DocxRevisionAction,
  DocxRevisionEntry,
} from './types';

export interface DocxSidePanelProps {
  variant: 'sidebar' | 'drawer';
  locale: DocxLocale;
  showCommentPanel: boolean;
  showRevisionPanel: boolean;
  effectiveTab: 'comments' | 'revisions';
  onTabChange: (tab: 'comments' | 'revisions') => void;
  comments: DocxCommentEntry[];
  revisions: DocxRevisionEntry[];
  activeCommentId: number | null;
  activeRevisionId: string | null;
  onSelectComment: (commentId: number) => void;
  onSelectRevision: (revision: DocxRevisionEntry) => void;
  onResolveRevisions?: (revisionIds: string[], action: DocxRevisionAction) => void;
}

export function DocxSidePanel({
  variant,
  locale,
  showCommentPanel,
  showRevisionPanel,
  effectiveTab,
  onTabChange,
  comments,
  revisions,
  activeCommentId,
  activeRevisionId,
  onSelectComment,
  onSelectRevision,
  onResolveRevisions,
}: DocxSidePanelProps) {
  const t = getDocxMessages(locale);

  if (showCommentPanel && !showRevisionPanel) {
    return (
      <CommentPanel
        variant={variant}
        comments={comments}
        activeCommentId={activeCommentId}
        onSelectComment={onSelectComment}
        locale={locale}
      />
    );
  }

  if (showRevisionPanel && !showCommentPanel) {
    return (
      <RevisionPanel
        variant={variant}
        revisions={revisions}
        activeRevisionId={activeRevisionId}
        onSelectRevision={onSelectRevision}
        onResolveRevisions={onResolveRevisions}
        locale={locale}
      />
    );
  }

  const Wrapper = variant === 'sidebar' ? 'aside' : 'section';
  return (
    <Wrapper
      className={variant === 'sidebar' ? 'tk-docx-comments-sidebar' : 'tk-docx-comments-drawer'}
      data-testid={
        variant === 'sidebar'
          ? effectiveTab === 'comments'
            ? 'docx-comments-sidebar'
            : 'docx-revisions-sidebar'
          : effectiveTab === 'comments'
            ? 'docx-comments-drawer'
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
          onClick={() => onTabChange('comments')}
        >
          {t.commentsTab(comments.length)}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={effectiveTab === 'revisions'}
          data-testid="docx-panel-tab-revisions"
          className={`tk-docx-panel-tab${effectiveTab === 'revisions' ? ' tk-docx-panel-tab-active' : ''}`}
          onClick={() => onTabChange('revisions')}
        >
          {t.revisionsTab(revisions.length)}
        </button>
      </div>
      {effectiveTab === 'comments' ? (
        <CommentPanel
          variant={variant}
          comments={comments}
          activeCommentId={activeCommentId}
          onSelectComment={onSelectComment}
          embedded
          locale={locale}
        />
      ) : (
        <RevisionPanel
          variant={variant}
          revisions={revisions}
          activeRevisionId={activeRevisionId}
          onSelectRevision={onSelectRevision}
          onResolveRevisions={onResolveRevisions}
          embedded
          locale={locale}
        />
      )}
    </Wrapper>
  );
}
