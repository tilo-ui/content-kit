/**
 * DocxDemo — /docx 入口交互演示
 *
 * 三个场景 Tab：
 *   1. 审阅预览（DocxPreview 受控 html 直渲 + 批注/修订双 Tab + 投影插槽双视角切换）；
 *   2. 修订对比（DocxComparePreview 受控直渲 + mergeRevisionsToChanges 自动归并卡片 + 无差异对照）；
 *   3. 审查报告联动（MarkdownContent + createReviewTagComponents ↔ DocxPreviewHandle.scrollToAnchor）。
 *
 * 本页采用预置合成 HTML 受控直渲，不内置 WASM 静态资源；真实 .docx 二进制解析与对比
 * 由宿主注入 workerUrl 与 wasmBasePath（见底部代码参考）。
 */
import { useMemo, useRef, useState } from 'react';
import {
  DocxComparePreview,
  DocxPreview,
  type DocxPreviewHandle,
} from '@tilo-ui/content-kit/docx';
import {
  createReviewTagComponents,
  DocxMarkdownProjection,
  MarkdownContent,
  REVIEW_CUSTOM_TAGS,
} from '@tilo-ui/content-kit/markdown';
import DemoCard from './DemoCard';
import { Tabs } from './Tabs';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { Toast, useToast } from './Toast';
import { SNIPPETS, SNIPPETS_EN } from '../data/snippets';
import {
  DOCX_COMPARE_HTML,
  DOCX_COMPARE_HTML_EN,
  DOCX_COMPARE_NO_DIFF_HTML,
  DOCX_COMPARE_NO_DIFF_HTML_EN,
  DOCX_COMPARE_REVISIONS,
  DOCX_COMPARE_REVISIONS_EN,
  DOCX_REPORT_MARKDOWN,
  DOCX_REPORT_MARKDOWN_EN,
  DOCX_REVIEW_COMMENTS,
  DOCX_REVIEW_COMMENTS_EN,
  DOCX_REVIEW_HTML_CLEAN,
  DOCX_REVIEW_HTML_CLEAN_EN,
  DOCX_REVIEW_HTML_WITH_REVISIONS,
  DOCX_REVIEW_HTML_WITH_REVISIONS_EN,
  DOCX_REVIEW_REVISIONS,
  DOCX_REVIEW_REVISIONS_EN,
} from '../data/docxSamples';

type DemoTab = 'review' | 'compare' | 'report';

export function DocxDemo({ locale = 'zh' }: { locale?: 'zh' | 'en' }) {
  const isEn = locale === 'en';
  const [tab, setTab] = useState<DemoTab>('review');
  const [showRevisions, setShowRevisions] = useState(true);
  const [paginated, setPaginated] = useState(false);
  const [compareMode, setCompareMode] = useState<'diff' | 'no-diff'>('diff');
  const reportPreviewRef = useRef<DocxPreviewHandle | null>(null);
  const { toast, show } = useToast(2600);

  const reviewHtml = isEn
    ? showRevisions
      ? DOCX_REVIEW_HTML_WITH_REVISIONS_EN
      : DOCX_REVIEW_HTML_CLEAN_EN
    : showRevisions
      ? DOCX_REVIEW_HTML_WITH_REVISIONS
      : DOCX_REVIEW_HTML_CLEAN;
  const reviewRevisions = isEn ? DOCX_REVIEW_REVISIONS_EN : DOCX_REVIEW_REVISIONS;
  const reviewComments = isEn ? DOCX_REVIEW_COMMENTS_EN : DOCX_REVIEW_COMMENTS;
  const compareHtml = isEn
    ? compareMode === 'diff'
      ? DOCX_COMPARE_HTML_EN
      : DOCX_COMPARE_NO_DIFF_HTML_EN
    : compareMode === 'diff'
      ? DOCX_COMPARE_HTML
      : DOCX_COMPARE_NO_DIFF_HTML;
  const compareRevisions =
    compareMode === 'diff'
      ? isEn
        ? DOCX_COMPARE_REVISIONS_EN
        : DOCX_COMPARE_REVISIONS
      : [];
  const reportHtml = isEn ? DOCX_REVIEW_HTML_WITH_REVISIONS_EN : DOCX_REVIEW_HTML_WITH_REVISIONS;
  const reportMarkdown = isEn ? DOCX_REPORT_MARKDOWN_EN : DOCX_REPORT_MARKDOWN;
  const docxSnippet = isEn ? SNIPPETS_EN.docx : SNIPPETS.docx;
  const docxReportSnippet = isEn ? SNIPPETS_EN.docxReport : SNIPPETS.docxReport;

  const reviewTagComponents = useMemo(
    () =>
      createReviewTagComponents({
        jumpTitlePrefix: isEn ? 'Locate in document' : '定位到正文',
        onJumpAnchor: (needle, anchorId) => {
          const hit = anchorId
            ? reportPreviewRef.current?.scrollToAnchor(anchorId, needle)
            : reportPreviewRef.current?.scrollToText(needle);
          if (isEn) {
            show(
              hit
                ? `Located "${needle || anchorId}"`
                : `Could not find "${needle || anchorId}" in document`,
            );
          } else {
            show(hit ? `已定位「${needle || anchorId}」` : `未在正文找到「${needle || anchorId}」`);
          }
        },
      }),
    [isEn, show],
  );

  return (
    <DemoCard
      id="docx"
      entry="/docx"
      title={isEn ? 'Word Review & Redline Comparison' : 'Word 审阅与修订对比'}
      description={
        isEn ? (
          <>
            Pure frontend Word review powered by <code>DocxPreview</code> and{' '}
            <code>DocxComparePreview</code>. <code>/docx</code> has zero static dependency on{' '}
            <code>react-markdown</code>, <code>turndown</code>, or <code>docxodus</code>; Markdown
            projection and review tags live in <code>/markdown</code> and connect via slots and
            imperative handles.
          </>
        ) : (
          <>
            基于 <code>DocxPreview</code> 与 <code>DocxComparePreview</code> 的纯前端 Word
            审阅能力。<code>/docx</code> 不静态依赖 <code>react-markdown</code>、
            <code>turndown</code> 或 <code>docxodus</code>；Markdown 投影与审阅报告标签均归属{' '}
            <code>/markdown</code> 并通过插槽与句柄解耦联动。
          </>
        )
      }
    >
      <div className="demo-toolbar">
        <Tabs
          items={
            isEn
              ? [
                  { id: 'review', label: 'Review Preview' },
                  { id: 'compare', label: 'Revision Compare' },
                  { id: 'report', label: 'Report Link' },
                ]
              : [
                  { id: 'review', label: '审阅预览' },
                  { id: 'compare', label: '修订对比' },
                  { id: 'report', label: '审查报告联动' },
                ]
          }
          value={tab}
          onChange={setTab}
          label={isEn ? 'Word demo scenarios' : 'Word 演示场景'}
        />
        {tab === 'compare' && (
          <Tabs
            items={
              isEn
                ? [
                    { id: 'diff', label: 'With Diff' },
                    { id: 'no-diff', label: 'No Diff' },
                  ]
                : [
                    { id: 'diff', label: '有差异样例' },
                    { id: 'no-diff', label: '无差异样例' },
                  ]
            }
            value={compareMode}
            onChange={setCompareMode}
            label={isEn ? 'Comparison sample' : '对比样例'}
          />
        )}
      </div>

      {tab === 'review' && (
        <DocxPreview
          html={reviewHtml}
          revisions={reviewRevisions}
          comments={reviewComments}
          fileName={
            isEn
              ? 'Software Technical Services Agreement (Sample)'
              : '软件技术服务协议（演示样稿）'
          }
          locale={locale}
          showRevisions={showRevisions}
          onShowRevisionsChange={setShowRevisions}
          paginated={paginated}
          onPaginatedChange={setPaginated}
          renderMarkdownView={(html) => (
            <DocxMarkdownProjection
              html={html}
              emptyText={isEn ? 'No content to display' : undefined}
            />
          )}
          onResolveRevisions={(ids, action) => {
            if (isEn) {
              show(
                `Simulated ${action === 'accept' ? 'accepting' : 'rejecting'} ${ids.length} revision(s): ${ids.join(', ')}`,
              );
            } else {
              show(
                `已模拟${action === 'accept' ? '接受' : '拒绝'} ${ids.length} 条修订：${ids.join(', ')}`,
              );
            }
          }}
        />
      )}

      {tab === 'compare' && (
        <DocxComparePreview
          html={compareHtml}
          revisions={compareRevisions}
          fileName={
            isEn
              ? 'Software Technical Services Agreement Comparison'
              : '软件技术服务协议修订对比'
          }
          locale={locale}
          onResolveChange={(item, action) => {
            if (isEn) {
              show(
                `Simulated ${action === 'accept' ? 'accepting' : 'rejecting'} "${item.changeId}" (${item.revisionIds.length} revision node(s))`,
              );
            } else {
              show(
                `已模拟${action === 'accept' ? '接受' : '拒绝'}「${item.changeId}」（${item.revisionIds.length} 个修订节点）`,
              );
            }
          }}
        />
      )}

      {tab === 'report' && (
        <div className="docx-report-split">
          <div className="docx-report-preview">
            <DocxPreview
              ref={reportPreviewRef}
              html={reportHtml}
              fileName={isEn ? 'Review Linked Sample' : '审阅联动样稿'}
              locale={locale}
              testId="docx-report-preview"
            />
          </div>
          <aside className="docx-report-panel" aria-label={isEn ? 'Review report' : '审阅报告'}>
            <MarkdownContent
              content={reportMarkdown}
              customTags={[...REVIEW_CUSTOM_TAGS]}
              customTagComponents={reviewTagComponents}
              paragraphTag="div"
            />
          </aside>
        </div>
      )}

      <p className="demo-note">
        {isEn ? (
          <>
            This demo renders prebuilt synthetic HTML directly without loading WASM binaries. In
            production, pass <code>data</code> (or <code>originalData</code> +{' '}
            <code>modifiedData</code>) together with static asset paths to{' '}
            <code>DocxPreview</code> / <code>DocxComparePreview</code>.
          </>
        ) : (
          <>
            本演示使用预置合成 HTML 直渲，不加载 WASM 二进制；生产接入时只需向{' '}
            <code>DocxPreview</code> / <code>DocxComparePreview</code> 传入 <code>data</code>（或{' '}
            <code>originalData</code> + <code>modifiedData</code>）与静态资源路径即可。
          </>
        )}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-docx"
          title={isEn ? 'Code Reference' : '代码参考'}
          summary={
            isEn
              ? 'Minimal examples for local Worker integration and review report anchor handles.'
              : '本地 Worker 接入与审阅报告标签联动句柄的最小示例。'
          }
        >
          <CodeSample label="/docx" code={docxSnippet} />
          <CodeSample label="/docx + /markdown" code={docxReportSnippet} />
        </Accordion>
      </div>

      <Toast toast={toast} />
    </DemoCard>
  );
}

export default DocxDemo;
