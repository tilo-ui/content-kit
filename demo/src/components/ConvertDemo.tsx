/**
 * ConvertDemo — /convert 入口演示：Markdown ⇄ HTML 双向转换（中英双语）
 */
import { useEffect, useState } from 'react';
import {
  ensureHtml,
  ensureInlineHtml,
  htmlToMarkdown,
  projectDocxHtmlToMarkdown,
} from '@tilo-ui/content-kit/convert';
import { useLocale } from '../i18n';
import DemoCard from './DemoCard';
import { SplitPanes } from './SplitPanes';
import { Tabs } from './Tabs';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS, SNIPPETS_EN } from '../data/snippets';
import { CONVERT_COMPLEX_TABLE_SAMPLE } from '../data/docxSamples';

const MARKDOWN_SAMPLE_ZH = `**用户**：陈女士，金卡会员，近 30 天下单 4 次。

诉求：人体工学椅坐垫塌陷，希望 **补发** 而非退货。

| 订单号 | 商品 | 状态 |
| :-- | --- | --- |
| A20261112 | 人体工学椅 | 已补发 |`;

const MARKDOWN_SAMPLE_EN = `**Customer**: Claire, Gold member, 4 orders in the last 30 days.

Request: seat cushion sank; prefers a **replacement** over a refund.

| Order ID | Item | Status |
| :-- | --- | --- |
| A20261112 | Ergonomic Chair | Dispatched |`;

const HTML_SAMPLE_ZH = `<h2>工单 A20261112 处理结果</h2>
<p>已核对到货照片，本次按质量问题处理：<strong>补发坐垫</strong>，运费由我们承担。</p>
<p>物流单号生成后自动推送短信，无需再次咨询。</p>`;

const HTML_SAMPLE_EN = `<h2>Ticket A20261112 Resolution</h2>
<p>Delivery photos confirmed. Covered as a quality issue: <strong>free cushion replacement</strong>.</p>
<p>Tracking details will be sent automatically once shipped.</p>`;

const COMPLEX_TABLE_SAMPLE_EN = `<style>
  .center-title { text-align: center; font-weight: 700; }
  .head-cell { background-color: #f1f5f9; font-weight: 700; }
</style>
<p class="center-title">Acceptance Checklist</p>
<table>
  <thead>
    <tr><th class="head-cell" colspan="2">Deliverable</th><th class="head-cell">Status</th></tr>
  </thead>
  <tbody>
    <tr><td rowspan="2">Phase 1</td><td><table><tr><td>Sub-item A</td></tr><tr><td>Sub-item B</td></tr></table></td><td>Done</td></tr>
    <tr><td>Integration Report</td><td>Pending</td></tr>
  </tbody>
</table>`;

type Action = 'ensureHtml' | 'ensureInlineHtml' | 'htmlToMarkdown' | 'projectDocxHtmlToMarkdown';

const ACTIONS_ZH: Array<{ key: Action; label: string; hint: string }> = [
  { key: 'ensureHtml', label: 'ensureHtml', hint: '任意输入 → 块级 HTML（编辑器块上下文）' },
  { key: 'ensureInlineHtml', label: 'ensureInlineHtml', hint: '纯文本 → 行内 HTML（选区内联上下文，不额外包裹块标签）' },
  { key: 'htmlToMarkdown', label: 'htmlToMarkdown', hint: 'HTML → Markdown（修复 colspan 合并表头与嵌套表拍平）' },
  { key: 'projectDocxHtmlToMarkdown', label: 'projectDocxHtmlToMarkdown', hint: 'Word HTML → Markdown 占位 + 结构化复杂表 JSON' },
];

const ACTIONS_EN: Array<{ key: Action; label: string; hint: string }> = [
  { key: 'ensureHtml', label: 'ensureHtml', hint: 'Any input → block-level HTML for editors' },
  { key: 'ensureInlineHtml', label: 'ensureInlineHtml', hint: 'Inline text → inline HTML without wrapping <p>' },
  { key: 'htmlToMarkdown', label: 'htmlToMarkdown', hint: 'HTML → Markdown (expands colspan headers & excludes nested tables)' },
  { key: 'projectDocxHtmlToMarkdown', label: 'projectDocxHtmlToMarkdown', hint: 'Word HTML → Markdown placeholders + structured rich tables' },
];

export function ConvertDemo() {
  const isEn = useLocale() === 'en';
  const [sample, setSample] = useState<'html' | 'markdown' | 'complexTable'>('html');
  const [input, setInput] = useState(isEn ? HTML_SAMPLE_EN : HTML_SAMPLE_ZH);
  const [output, setOutput] = useState('');
  const [active, setActive] = useState<Action | null>(null);

  const sampleContent = (kind: 'html' | 'markdown' | 'complexTable') => {
    if (kind === 'html') return isEn ? HTML_SAMPLE_EN : HTML_SAMPLE_ZH;
    if (kind === 'markdown') return isEn ? MARKDOWN_SAMPLE_EN : MARKDOWN_SAMPLE_ZH;
    return isEn ? COMPLEX_TABLE_SAMPLE_EN : CONVERT_COMPLEX_TABLE_SAMPLE;
  };

  useEffect(() => {
    setInput(sampleContent(sample));
    setOutput('');
    setActive(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEn]);

  const switchSample = (kind: 'html' | 'markdown' | 'complexTable') => {
    setSample(kind);
    setInput(sampleContent(kind));
    setOutput('');
    setActive(null);
  };

  const run = (action: Action) => {
    setActive(action);
    if (action === 'ensureHtml') setOutput(ensureHtml(input));
    if (action === 'ensureInlineHtml') setOutput(ensureInlineHtml(input));
    if (action === 'htmlToMarkdown') setOutput(htmlToMarkdown(input));
    if (action === 'projectDocxHtmlToMarkdown') {
      setOutput(JSON.stringify(projectDocxHtmlToMarkdown(input), null, 2));
    }
  };

  const actions = isEn ? ACTIONS_EN : ACTIONS_ZH;

  return (
    <DemoCard
      id="convert"
      entry="/convert"
      title={isEn ? 'Bidirectional Conversion' : '双向转换'}
      description={
        isEn ? (
          <>
            Dual-engine <code>marked</code> + <code>turndown</code> converter for Markdown → HTML
            and HTML → Markdown (including Word paste and merged-header tables). Pick a sample and
            run any function below.
          </>
        ) : (
          <>
            marked + turndown 双引擎：Markdown → HTML（编辑器富文本上下文）与
            HTML → Markdown（Word 粘贴 / 历史工单入库）。切换样例后点击函数按钮，
            输入文本可直接编辑 —— 样例是日常售后工单，与行业无关。
          </>
        )
      }
    >
      <div className="demo-toolbar">
        <Tabs
          items={[
            { id: 'html', label: isEn ? 'HTML Ticket' : 'HTML 站内信' },
            { id: 'markdown', label: isEn ? 'Markdown Note' : 'Markdown 备注' },
            { id: 'complexTable', label: isEn ? 'Merged / Nested Table' : '合并表头 / 嵌套表' },
          ]}
          value={sample}
          onChange={switchSample}
          label={isEn ? 'Sample type' : '样例类型'}
        />
      </div>

      <SplitPanes
        label={isEn ? 'Conversion input and output' : '转换输入输出'}
        panes={[
          {
            id: 'input',
            label: isEn ? 'Input' : '输入',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">{isEn ? 'Input' : '输入'}</span>
                <textarea
                  id="convert-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  spellCheck={false}
                  rows={9}
                />
              </>
            ),
          },
          {
            id: 'output',
            label: isEn ? 'Output' : '输出',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">{isEn ? 'Output' : '输出'}</span>
                <pre className="code-out">
                  {output || (isEn ? 'Click a function button below to convert' : '点击下方函数按钮执行转换')}
                </pre>
              </>
            ),
          },
        ]}
      />

      <div className="demo-controls demo-actions">
        {actions.map((a) => (
          <button
            key={a.key}
            className={active === a.key ? 'btn primary' : 'btn'}
            title={a.hint}
            onClick={() => run(a.key)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <p className="demo-note">
        {isEn
          ? 'Compare htmlToMarkdown (GFM colspan expansion excluding nested tables) vs. projectDocxHtmlToMarkdown (extracting rowspan, nested tables, and styles for DocxMarkdownProjection).'
          : 'HTML 样例适合演示 htmlToMarkdown；Markdown 样例适合演示 ensureHtml / ensureInlineHtml；「合并表头 / 嵌套表」可对比 htmlToMarkdown（纯 GFM 展开 colspan 并排除嵌套表）与 projectDocxHtmlToMarkdown（提取 rowspan / 嵌套表与样式元数据供 DocxMarkdownProjection 渲染）。'}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-convert"
          title={isEn ? 'Code reference' : '代码参考'}
          summary={
            isEn
              ? 'Minimal usage for ensureHtml, ensureInlineHtml, and htmlToMarkdown.'
              : 'ensureHtml / ensureInlineHtml / htmlToMarkdown 的最小用法。'
          }
        >
          <CodeSample label="/convert" code={isEn ? SNIPPETS_EN.convert : SNIPPETS.convert} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default ConvertDemo;
