/**
 * ReviewTagsDemo — /markdown 页面附带的审阅报告标签 Preset 演示卡（中英双语）
 */
import { useMemo } from 'react';
import {
  createReviewTagComponents,
  MarkdownContent,
  REVIEW_CUSTOM_TAGS,
} from '@tilo-ui/content-kit/markdown';
import { useLocale } from '../i18n';
import { buildRouteHref } from '../router';
import DemoCard from './DemoCard';
import { Toast, useToast } from './Toast';
import { DOCX_REPORT_MARKDOWN, DOCX_REPORT_MARKDOWN_EN } from '../data/docxSamples';

export function ReviewTagsDemo() {
  const locale = useLocale();
  const isEn = locale === 'en';
  const { toast, show } = useToast(2400);

  const customTagComponents = useMemo(
    () =>
      createReviewTagComponents({
        jumpTitlePrefix: isEn ? 'Locate in document' : '定位到原文',
        onJumpAnchor: (needle, anchorId) => {
          show(
            isEn
              ? `Anchor callback: needle=${needle || '-'} / anchorId=${anchorId || '-'}`
              : `触发定位回调：needle=${needle || '-'} / anchorId=${anchorId || '-'}`,
          );
        },
      }),
    [isEn, show],
  );

  return (
    <DemoCard
      id="review-tags"
      entry="/markdown"
      title={isEn ? 'Review Report Tag Preset' : '审阅报告标签 Preset'}
      description={
        isEn ? (
          <>
            Render <code>risk-chip</code>, <code>change-chip</code>, and <code>anchor-jump</code>{' '}
            out of the box with <code>REVIEW_CUSTOM_TAGS</code> and{' '}
            <code>createReviewTagComponents</code>. Invalid attributes fall back safely. See full
            Word linkage in <a href={buildRouteHref('/docx', locale)}>Word Review &amp; Compare</a>.
          </>
        ) : (
          <>
            通过 <code>REVIEW_CUSTOM_TAGS</code> 与 <code>createReviewTagComponents</code>{' '}
            开箱即用渲染 <code>risk-chip</code>、<code>change-chip</code>、<code>anchor-jump</code>
            ，非法属性自动回落默认样式。完整与 Word 原文联动效果见{' '}
            <a href={buildRouteHref('/docx', locale)}>Word 审阅与对比</a>。
          </>
        )
      }
    >
      <MarkdownContent
        content={isEn ? DOCX_REPORT_MARKDOWN_EN : DOCX_REPORT_MARKDOWN}
        customTags={[...REVIEW_CUSTOM_TAGS]}
        customTagComponents={customTagComponents}
        paragraphTag="div"
      />
      <Toast toast={toast} />
    </DemoCard>
  );
}

export default ReviewTagsDemo;
