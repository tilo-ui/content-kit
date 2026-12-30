/**
 * DocxConvertDemo — /convert 页 Word（.docx HTML）转 Markdown 与实时预览演示卡
 *
 * 展示如何在零 WASM 前提下，对 Docxodus 风格的 Word HTML 执行：
 *   1. 渲染效果预览（DocxMarkdownProjection 实时渲染对齐块、GFM 平面表与复杂合并/嵌套表）；
 *   2. 结构化结果（projectDocxHtmlToMarkdown 返回的 markdown 与 tables JSON）；
 *   3. 纯 GFM 对比（htmlToMarkdown 展开 colspan 并排除嵌套表的对照输出）。
 */
import { useEffect, useMemo, useState } from 'react';
import { htmlToMarkdown, projectDocxHtmlToMarkdown } from '@tilo-ui/content-kit/convert';
import { DocxMarkdownProjection } from '@tilo-ui/content-kit/markdown';
import { useLocale } from '../i18n';
import { buildRouteHref } from '../router';
import DemoCard from './DemoCard';
import { SplitPanes } from './SplitPanes';
import { Tabs } from './Tabs';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS, SNIPPETS_EN } from '../data/snippets';
import { DOCX_CONVERT_HTML_EN, DOCX_CONVERT_HTML_ZH } from '../data/docxSamples';

type InputView = 'source' | 'preview';
type OutputView = 'rendered' | 'structured' | 'gfm';

export function DocxConvertDemo() {
  const locale = useLocale();
  const isEn = locale === 'en';
  const defaultHtml = isEn ? DOCX_CONVERT_HTML_EN : DOCX_CONVERT_HTML_ZH;

  const [htmlInput, setHtmlInput] = useState(defaultHtml);
  const [inputView, setInputView] = useState<InputView>('source');
  const [outputView, setOutputView] = useState<OutputView>('rendered');

  useEffect(() => {
    setHtmlInput(isEn ? DOCX_CONVERT_HTML_EN : DOCX_CONVERT_HTML_ZH);
  }, [isEn]);

  const projected = useMemo(() => projectDocxHtmlToMarkdown(htmlInput), [htmlInput]);
  const gfmOutput = useMemo(() => htmlToMarkdown(htmlInput), [htmlInput]);
  const structuredJson = useMemo(() => JSON.stringify(projected, null, 2), [projected]);
  const richTableCount = useMemo(
    () => Object.keys(projected.tables).length,
    [projected.tables],
  );
  const markdownLines = useMemo(
    () => (projected.markdown ? projected.markdown.split('\n').length : 0),
    [projected.markdown],
  );
  const snippet = isEn ? SNIPPETS_EN.docxConvert : SNIPPETS.docxConvert;

  return (
    <DemoCard
      id="docx-convert"
      entry="/convert + /markdown"
      title={
        isEn
          ? 'Word (.docx HTML) to Markdown & Preview'
          : 'Word（.docx HTML）转 Markdown 与效果预览'
      }
      description={
        isEn ? (
          <>
            Edit a Docxodus-style Word HTML snippet (with <code>&lt;style&gt;</code> class
            alignments, a plain table, and a <code>colspan</code> / <code>rowspan</code> nested
            table) and compare <code>DocxMarkdownProjection</code>,{' '}
            <code>projectDocxHtmlToMarkdown</code>, and pure GFM <code>htmlToMarkdown</code> side
            by side.
          </>
        ) : (
          <>
            左侧为贴近真实 Docxodus 输出的 Word HTML 样例（含 <code>&lt;style&gt;</code>{' '}
            类对齐、普通平面表及 <code>colspan</code> / <code>rowspan</code> 嵌套复杂表）。支持直接编辑并实时对比{' '}
            <code>DocxMarkdownProjection</code> 渲染效果、<code>projectDocxHtmlToMarkdown</code>{' '}
            结构化结果与纯 GFM <code>htmlToMarkdown</code> 输出。
          </>
        )
      }
    >
      <div className="demo-toolbar">
        <div className="demo-controls">
          <Tabs
            items={
              isEn
                ? [
                    { id: 'source', label: 'HTML Source' },
                    { id: 'preview', label: 'Original Preview' },
                  ]
                : [
                    { id: 'source', label: 'HTML 源码' },
                    { id: 'preview', label: '原始效果预览' },
                  ]
            }
            value={inputView}
            onChange={setInputView}
            label={isEn ? 'Word HTML input view' : 'Word HTML 输入视图'}
          />
          <button
            type="button"
            className="btn ghost"
            onClick={() => setHtmlInput(defaultHtml)}
          >
            {isEn ? 'Reset sample' : '重置样例'}
          </button>
        </div>

        <Tabs
          items={
            isEn
              ? [
                  { id: 'rendered', label: 'Rendered Preview' },
                  { id: 'structured', label: 'Structured Output' },
                  { id: 'gfm', label: 'Pure GFM Compare' },
                ]
              : [
                  { id: 'rendered', label: '渲染效果预览' },
                  { id: 'structured', label: '结构化结果' },
                  { id: 'gfm', label: '纯 GFM 对比' },
                ]
          }
          value={outputView}
          onChange={setOutputView}
          label={isEn ? 'Conversion output view' : '转换输出视图'}
        />
      </div>

      <SplitPanes
        label={isEn ? 'Word HTML conversion comparison' : 'Word HTML 转换对照'}
        panes={[
          {
            id: 'word-input',
            label: isEn ? 'Word HTML Input' : 'Word HTML 输入',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn
                    ? inputView === 'source'
                      ? 'Word HTML Source (editable)'
                      : 'Original Word HTML Preview (sandboxed)'
                    : inputView === 'source'
                      ? 'Word HTML 源码（可编辑）'
                      : '原始 Word HTML 效果预览（沙箱隔离）'}
                </span>
                {inputView === 'source' ? (
                  <textarea
                    id="docx-convert-input"
                    data-testid="docx-convert-input"
                    value={htmlInput}
                    onChange={(e) => setHtmlInput(e.target.value)}
                    spellCheck={false}
                    rows={14}
                  />
                ) : (
                  <iframe
                    data-testid="docx-convert-iframe"
                    className="docx-convert-iframe"
                    sandbox=""
                    title={isEn ? 'Original Word HTML preview' : '原始 Word HTML 预览'}
                    srcDoc={htmlInput}
                  />
                )}
              </>
            ),
          },
          {
            id: 'word-output',
            label: isEn ? 'Converted Output' : '转换结果',
            className: 'demo-io-pane',
            content: (
              <>
                <div className="docx-convert-meta">
                  <span className="pane-label">
                    {isEn
                      ? outputView === 'rendered'
                        ? 'Rendered via DocxMarkdownProjection'
                        : outputView === 'structured'
                          ? 'projectDocxHtmlToMarkdown JSON'
                          : 'htmlToMarkdown (Pure GFM)'
                      : outputView === 'rendered'
                        ? 'DocxMarkdownProjection 实时渲染'
                        : outputView === 'structured'
                          ? 'projectDocxHtmlToMarkdown 结构化输出'
                          : 'htmlToMarkdown 纯 GFM 对照'}
                  </span>
                  <div className="docx-convert-chips" data-testid="docx-convert-stats">
                    <span className="chip">
                      {isEn ? 'Rich tables:' : '复杂表:'} <b>{richTableCount}</b>
                    </span>
                    <span className="chip">
                      {isEn ? 'Markdown lines:' : 'Markdown 行:'} <b>{markdownLines}</b>
                    </span>
                  </div>
                </div>

                {outputView === 'rendered' && (
                  <div
                    className="docx-convert-preview"
                    data-testid="docx-convert-rendered"
                  >
                    <DocxMarkdownProjection
                      html={htmlInput}
                      emptyText={isEn ? 'No content to display' : undefined}
                    />
                  </div>
                )}

                {outputView === 'structured' && (
                  <pre className="code-out docx-convert-code" data-testid="docx-convert-structured">
                    {structuredJson}
                  </pre>
                )}

                {outputView === 'gfm' && (
                  <pre className="code-out docx-convert-code" data-testid="docx-convert-gfm">
                    {gfmOutput}
                  </pre>
                )}
              </>
            ),
          },
        ]}
      />

      <p className="demo-note">
        {isEn ? (
          <>
            Boundary: converting binary <code>.docx</code> files into HTML runs inside a host
            Worker on{' '}
            <a href={buildRouteHref('/docx', locale)}>Word Review &amp; Compare (/docx)</a>. This
            page performs zero-WASM HTML ⇄ Markdown conversion and rich-table extraction only.
          </>
        ) : (
          <>
            边界说明：二进制 <code>.docx</code> 解析为 HTML 由宿主 Worker 在{' '}
            <a href={buildRouteHref('/docx', locale)}>Word 审阅与对比（/docx）</a>{' '}
            侧完成；本页仅负责零 WASM 的 HTML ⇄ Markdown 转换与复杂表格结构提取。
          </>
        )}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-docx-convert"
          title={isEn ? 'Code reference' : '代码参考'}
          summary={
            isEn
              ? 'Combine projectDocxHtmlToMarkdown with DocxMarkdownProjection for Word HTML previews.'
              : '组合 projectDocxHtmlToMarkdown 与 DocxMarkdownProjection 实现 Word HTML 转 Markdown 与渲染。'
          }
        >
          <CodeSample label="/convert + /markdown" code={snippet} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default DocxConvertDemo;
