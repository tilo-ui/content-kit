/**
 * DocxDemo — /docx 入口交互演示
 *
 * 三个场景 Tab：
 *   1. 审阅预览（4 组样例：合同审阅 / 横竖混排长表 / 仅修订无批注 / 无修订定稿 + 宽窄容器模拟）；
 *   2. 修订对比（3 组样例：有差异 / 仅格式修订 / 无差异 + 宽窄容器模拟）；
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
  DOCX_CLEAN_FINAL_HTML_EN,
  DOCX_CLEAN_FINAL_HTML_ZH,
  DOCX_COMPARE_FORMAT_ONLY_HTML_EN,
  DOCX_COMPARE_FORMAT_ONLY_HTML_ZH,
  DOCX_COMPARE_FORMAT_ONLY_REVISIONS_EN,
  DOCX_COMPARE_FORMAT_ONLY_REVISIONS_ZH,
  DOCX_COMPARE_HTML,
  DOCX_COMPARE_HTML_EN,
  DOCX_COMPARE_NO_DIFF_HTML,
  DOCX_COMPARE_NO_DIFF_HTML_EN,
  DOCX_COMPARE_REVISIONS,
  DOCX_COMPARE_REVISIONS_EN,
  DOCX_MULTIPAGE_HTML_EN,
  DOCX_MULTIPAGE_HTML_ZH,
  DOCX_MULTIPAGE_REVISIONS_EN,
  DOCX_MULTIPAGE_REVISIONS_ZH,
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
  DOCX_REVISIONS_ONLY_HTML_EN,
  DOCX_REVISIONS_ONLY_HTML_ZH,
  DOCX_REVISIONS_ONLY_ITEMS_EN,
  DOCX_REVISIONS_ONLY_ITEMS_ZH,
} from '../data/docxSamples';

type DemoTab = 'review' | 'compare' | 'report';
type ReviewSampleId = 'contract' | 'multipage' | 'revisions-only' | 'clean';
type CompareMode = 'diff' | 'format-only' | 'no-diff';
type ViewportMode = 'wide' | 'narrow';

export function DocxDemo({ locale = 'zh' }: { locale?: 'zh' | 'en' }) {
  const isEn = locale === 'en';
  const [tab, setTab] = useState<DemoTab>('review');
  const [reviewSample, setReviewSample] = useState<ReviewSampleId>('contract');
  const [showRevisions, setShowRevisions] = useState(true);
  const [paginated, setPaginated] = useState(false);
  const [compareMode, setCompareMode] = useState<CompareMode>('diff');
  const [viewport, setViewport] = useState<ViewportMode>('wide');
  const reportPreviewRef = useRef<DocxPreviewHandle | null>(null);
  const { toast, show } = useToast(2600);

  const handleReviewSampleChange = (next: ReviewSampleId) => {
    setReviewSample(next);
    if (next === 'multipage') {
      setPaginated(true);
      setShowRevisions(true);
    } else if (next === 'contract') {
      setPaginated(false);
      setShowRevisions(true);
    } else if (next === 'revisions-only') {
      setPaginated(false);
      setShowRevisions(true);
    } else {
      setPaginated(false);
      setShowRevisions(false);
    }
  };

  const reviewPayload = useMemo(() => {
    if (reviewSample === 'multipage') {
      return {
        html: isEn ? DOCX_MULTIPAGE_HTML_EN : DOCX_MULTIPAGE_HTML_ZH,
        revisions: isEn ? DOCX_MULTIPAGE_REVISIONS_EN : DOCX_MULTIPAGE_REVISIONS_ZH,
        comments: [],
        fileName: isEn
          ? 'Annual Delivery Specification (Mixed Sections)'
          : '年度系统交付规范（横竖混排长表）',
      };
    }
    if (reviewSample === 'revisions-only') {
      return {
        html: isEn ? DOCX_REVISIONS_ONLY_HTML_EN : DOCX_REVISIONS_ONLY_HTML_ZH,
        revisions: isEn ? DOCX_REVISIONS_ONLY_ITEMS_EN : DOCX_REVISIONS_ONLY_ITEMS_ZH,
        comments: [],
        fileName: isEn
          ? 'Confidentiality Undertaking (Revisions Only)'
          : '保密承诺函（仅修订无批注）',
      };
    }
    if (reviewSample === 'clean') {
      return {
        html: isEn ? DOCX_CLEAN_FINAL_HTML_EN : DOCX_CLEAN_FINAL_HTML_ZH,
        revisions: [],
        comments: [],
        fileName: isEn
          ? 'Software Technical Services Agreement (Clean Final)'
          : '软件技术服务协议（无修订定稿）',
      };
    }
    return {
      html: isEn
        ? showRevisions
          ? DOCX_REVIEW_HTML_WITH_REVISIONS_EN
          : DOCX_REVIEW_HTML_CLEAN_EN
        : showRevisions
          ? DOCX_REVIEW_HTML_WITH_REVISIONS
          : DOCX_REVIEW_HTML_CLEAN,
      revisions: isEn ? DOCX_REVIEW_REVISIONS_EN : DOCX_REVIEW_REVISIONS,
      comments: isEn ? DOCX_REVIEW_COMMENTS_EN : DOCX_REVIEW_COMMENTS,
      fileName: isEn
        ? 'Software Technical Services Agreement (Sample)'
        : '软件技术服务协议（演示样稿）',
    };
  }, [isEn, reviewSample, showRevisions]);

  const comparePayload = useMemo(() => {
    if (compareMode === 'format-only') {
      return {
        html: isEn ? DOCX_COMPARE_FORMAT_ONLY_HTML_EN : DOCX_COMPARE_FORMAT_ONLY_HTML_ZH,
        revisions: isEn
          ? DOCX_COMPARE_FORMAT_ONLY_REVISIONS_EN
          : DOCX_COMPARE_FORMAT_ONLY_REVISIONS_ZH,
      };
    }
    if (compareMode === 'no-diff') {
      return {
        html: isEn ? DOCX_COMPARE_NO_DIFF_HTML_EN : DOCX_COMPARE_NO_DIFF_HTML,
        revisions: [],
      };
    }
    return {
      html: isEn ? DOCX_COMPARE_HTML_EN : DOCX_COMPARE_HTML,
      revisions: isEn ? DOCX_COMPARE_REVISIONS_EN : DOCX_COMPARE_REVISIONS,
    };
  }, [compareMode, isEn]);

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

  const stageClass = `docx-stage${viewport === 'narrow' ? ' docx-stage-narrow' : ''}`;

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

        {(tab === 'review' || tab === 'compare') && (
          <div className="demo-controls" role="group" aria-label={isEn ? 'Container width' : '容器宽度'}>
            <button
              type="button"
              className={viewport === 'wide' ? 'btn primary' : 'btn'}
              aria-pressed={viewport === 'wide'}
              onClick={() => setViewport('wide')}
              data-testid="docx-viewport-wide"
            >
              {isEn ? 'Wide 100%' : '宽屏 100%'}
            </button>
            <button
              type="button"
              className={viewport === 'narrow' ? 'btn primary' : 'btn'}
              aria-pressed={viewport === 'narrow'}
              onClick={() => setViewport('narrow')}
              data-testid="docx-viewport-narrow"
            >
              {isEn ? 'Narrow 520px' : '窄屏 520px'}
            </button>
          </div>
        )}
      </div>

      {tab === 'review' && (
        <div className="demo-toolbar docx-sample-bar">
          <span className="pane-label">{isEn ? 'Sample' : '选择样例'}</span>
          <Tabs
            items={
              isEn
                ? [
                    { id: 'contract', label: 'Contract Review' },
                    { id: 'multipage', label: 'Mixed Sections & Long Table' },
                    { id: 'revisions-only', label: 'Revisions Only' },
                    { id: 'clean', label: 'Clean Final' },
                  ]
                : [
                    { id: 'contract', label: '合同审阅' },
                    { id: 'multipage', label: '横竖混排长表' },
                    { id: 'revisions-only', label: '仅修订无批注' },
                    { id: 'clean', label: '无修订定稿' },
                  ]
            }
            value={reviewSample}
            onChange={handleReviewSampleChange}
            label={isEn ? 'Review preview samples' : '审阅预览样例'}
          />
        </div>
      )}

      {tab === 'compare' && (
        <div className="demo-toolbar docx-sample-bar">
          <span className="pane-label">{isEn ? 'Sample' : '对比样例'}</span>
          <Tabs
            items={
              isEn
                ? [
                    { id: 'diff', label: 'With Diff' },
                    { id: 'format-only', label: 'Format-Only' },
                    { id: 'no-diff', label: 'No Diff' },
                  ]
                : [
                    { id: 'diff', label: '有差异样例' },
                    { id: 'format-only', label: '仅格式修订' },
                    { id: 'no-diff', label: '无差异样例' },
                  ]
            }
            value={compareMode}
            onChange={setCompareMode}
            label={isEn ? 'Comparison sample' : '对比样例'}
          />
        </div>
      )}

      {tab === 'review' && (
        <div className={stageClass} data-testid="docx-demo-stage">
          <DocxPreview
            key={`${locale}-${reviewSample}`}
            html={reviewPayload.html}
            revisions={reviewPayload.revisions}
            comments={reviewPayload.comments}
            fileName={reviewPayload.fileName}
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
            onResolveRevisions={
              reviewPayload.revisions.length > 0
                ? (ids, action) => {
                    if (isEn) {
                      show(
                        `Simulated ${action === 'accept' ? 'accepting' : 'rejecting'} ${ids.length} revision(s): ${ids.join(', ')}`,
                      );
                    } else {
                      show(
                        `已模拟${action === 'accept' ? '接受' : '拒绝'} ${ids.length} 条修订：${ids.join(', ')}`,
                      );
                    }
                  }
                : undefined
            }
          />
        </div>
      )}

      {tab === 'compare' && (
        <div className={stageClass} data-testid="docx-demo-stage">
          <DocxComparePreview
            key={`${locale}-${compareMode}`}
            html={comparePayload.html}
            revisions={comparePayload.revisions}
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
        </div>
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
