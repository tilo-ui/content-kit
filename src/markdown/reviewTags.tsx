/**
 * reviewTags — 审阅报告自定义白名单标签 Preset（<risk-chip> / <change-chip> / <anchor-jump>）
 *
 * 与 MarkdownContent / StreamingMarkdown 的 `customTags` + `customTagComponents` 配合使用，
 * 可直接串联 `DocxPreviewHandle.scrollToAnchor` / `scrollToText`。
 */

import * as React from 'react';
import type { CustomTagComponents, CustomTagProps } from './types';

export const REVIEW_CUSTOM_TAGS = ['risk-chip', 'change-chip', 'anchor-jump'] as const;

export type ReviewRiskLevel = 'high' | 'medium' | 'low';
export type ReviewChangeKind = 'replace' | 'insert' | 'delete';

export interface ReviewTagPresetOptions {
  onJumpAnchor?: (needle: string, anchorId?: string) => void;
  jumpTitlePrefix?: string;
}

function normalizeRiskLevel(raw?: string): ReviewRiskLevel {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return 'low';
}

function normalizeChangeKind(raw?: string): ReviewChangeKind {
  if (raw === 'replace' || raw === 'delete' || raw === 'insert') return raw;
  return 'insert';
}

export function createReviewTagComponents(
  options: ReviewTagPresetOptions = {},
): CustomTagComponents {
  const { onJumpAnchor, jumpTitlePrefix = '定位到原文' } = options;

  return {
    'risk-chip': ({ attributes, children }: CustomTagProps) => {
      const level = normalizeRiskLevel(attributes.level);
      return (
        <span
          className={`tk-review-chip tk-review-risk-${level}`}
          data-risk-level={level}
        >
          {children}
        </span>
      );
    },
    'change-chip': ({ attributes, children }: CustomTagProps) => {
      const kind = normalizeChangeKind(attributes.type);
      return (
        <span
          className={`tk-review-chip tk-review-change-${kind}`}
          data-change-type={kind}
        >
          {children}
        </span>
      );
    },
    'anchor-jump': ({ attributes, children }: CustomTagProps) => {
      const needle = attributes.needle || '';
      const anchorId = attributes.anchorId || attributes['anchor-id'] || attributes.anchor || undefined;
      const titleLabel = needle || anchorId;
      const hasCjk = /[\u4e00-\u9fff]/.test(jumpTitlePrefix);
      const title = titleLabel
        ? hasCjk
          ? `${jumpTitlePrefix}「${titleLabel}」`
          : `${jumpTitlePrefix}: "${titleLabel}"`
        : jumpTitlePrefix;
      return (
        <button
          type="button"
          className="tk-review-jump-btn"
          title={title}
          onClick={() => onJumpAnchor?.(needle, anchorId)}
        >
          {children}
        </button>
      );
    },
  };
}
