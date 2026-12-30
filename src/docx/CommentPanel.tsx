/**
 * CommentPanel — 批注线程归并与渲染面板（宽屏右侧栏 / 窄屏抽屉 / 嵌入式 Tab 共用）
 */

import * as React from 'react';
import { getDocxMessages } from './i18n';
import type { DocxCommentEntry, DocxLocale } from './types';

export interface CommentThread {
  root: DocxCommentEntry;
  replies: DocxCommentEntry[];
}

export function buildCommentThreads(comments: DocxCommentEntry[]): CommentThread[] {
  const byAnchor = new Map<string, DocxCommentEntry>();
  for (const cmt of comments) {
    byAnchor.set(cmt.anchorId, cmt);
  }
  const repliesMap = new Map<string, DocxCommentEntry[]>();
  const roots: DocxCommentEntry[] = [];

  for (const cmt of comments) {
    if (cmt.parentAnchorId && byAnchor.has(cmt.parentAnchorId)) {
      const list = repliesMap.get(cmt.parentAnchorId) ?? [];
      list.push(cmt);
      repliesMap.set(cmt.parentAnchorId, list);
    } else {
      roots.push(cmt);
    }
  }

  return roots.map((root) => ({
    root,
    replies: repliesMap.get(root.anchorId) ?? [],
  }));
}

export function formatChineseDate(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface CommentPanelProps {
  variant: 'sidebar' | 'drawer';
  comments: DocxCommentEntry[];
  activeCommentId: number | null;
  onSelectComment: (commentId: number) => void;
  embedded?: boolean;
  locale?: DocxLocale;
}

export function CommentPanel({
  variant,
  comments,
  activeCommentId,
  onSelectComment,
  embedded = false,
  locale = 'zh',
}: CommentPanelProps) {
  const t = getDocxMessages(locale);
  const threads = React.useMemo(() => buildCommentThreads(comments), [comments]);
  const isSidebar = variant === 'sidebar';
  const Wrapper = embedded ? 'div' : isSidebar ? 'aside' : 'section';
  const titleText = isSidebar
    ? t.commentsSidebarTitle(comments.length)
    : t.commentsDrawerTitle(comments.length);

  return (
    <Wrapper
      className={
        embedded
          ? 'tk-docx-panel-embedded'
          : isSidebar
            ? 'tk-docx-comments-sidebar'
            : 'tk-docx-comments-drawer'
      }
      data-testid={
        embedded
          ? 'docx-comments-panel'
          : isSidebar
            ? 'docx-comments-sidebar'
            : 'docx-comments-drawer'
      }
    >
      {!embedded && <div className="tk-docx-comments-title">{titleText}</div>}
      <div className="tk-docx-comments-list">
        {threads.map(({ root, replies }) => {
          const isActive = activeCommentId === root.id;
          return (
            <div
              key={root.anchorId}
              role="button"
              tabIndex={0}
              data-testid={`docx-comment-card-${root.id}`}
              data-active={isActive ? 'true' : 'false'}
              className={`tk-docx-comment-card${isActive ? ' tk-docx-comment-card-active' : ''}${root.resolved ? ' tk-docx-comment-resolved' : ''}`}
              onClick={() => onSelectComment(root.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectComment(root.id);
                }
              }}
            >
              <div className="tk-docx-comment-header">
                <span className="tk-docx-comment-author">{root.author || t.defaultReviewer}</span>
                {root.date && (
                  <span className="tk-docx-comment-date">{formatChineseDate(root.date)}</span>
                )}
                {root.resolved && <span className="tk-docx-comment-badge">{t.resolvedBadge}</span>}
              </div>
              <div className="tk-docx-comment-text">{root.text}</div>
              {replies.length > 0 && (
                <div
                  className="tk-docx-comment-replies"
                  data-testid={`docx-comment-replies-${root.id}`}
                >
                  {replies.map((reply) => (
                    <div key={reply.anchorId} className="tk-docx-comment-reply">
                      <div className="tk-docx-comment-header">
                        <span className="tk-docx-comment-author">{reply.author || t.defaultReviewer}</span>
                        {reply.date && (
                          <span className="tk-docx-comment-date">
                            {formatChineseDate(reply.date)}
                          </span>
                        )}
                      </div>
                      <div className="tk-docx-comment-text">{reply.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Wrapper>
  );
}
