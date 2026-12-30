/**
 * ContentDemo — /content 入口演示：形态判定 + HTML 白名单清洗 + 表格列宽算法（中英双语）
 */
import { useEffect, useMemo, useState } from 'react';
import {
  calculateTableColumnWidths,
  containsDisguisedMarkdown,
  injectTableWidthsToHtml,
  isBlockContent,
  isHtml,
  isHtmlSubstantivelyEmpty,
  isMarkdown,
  sanitizeHtml,
} from '@tilo-ui/content-kit/content';
import { useLocale } from '../i18n';
import DemoCard from './DemoCard';
import { SplitPanes } from './SplitPanes';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS } from '../data/snippets';
import { MERGED_TABLE_HTML } from '../data/tableSamples';

const DIRTY_SAMPLE_ZH = `<p onclick="steal()">订单 A20261112 已发货</p>
<script>alert('xss')</script>
<iframe src="https://evil.example"></iframe>
<h2>售后处理结果</h2>
<p>已为您安排 <b>补发坐垫</b>，预计 2 个工作日送达。</p>
<a href="https://example.com/notice">查看物流</a>`;

const DIRTY_SAMPLE_EN = `<p onclick="steal()">Order A20261112 shipped</p>
<script>alert('xss')</script>
<iframe src="https://evil.example"></iframe>
<h2>Support Resolution</h2>
<p>We arranged a <b>replacement cushion</b> arriving in 2 business days.</p>
<a href="https://example.com/notice">Track shipment</a>`;

const TABLE_ROWS_ZH: string[][] = [
  ['序号', '商品名称', '处理方式', '时效'],
  ['1', '人体工学椅', '补发坐垫，运费商家承担', '2 个工作日'],
  ['2', '升降桌', '上门检修，超时自动退款', '48 小时内'],
  ['3', '显示器支架', '仅退款，无需寄回', '当日到账'],
];

const TABLE_ROWS_EN: string[][] = [
  ['#', 'Item', 'Action', 'ETA'],
  ['1', 'Ergonomic Chair', 'Free replacement cushion shipped', '2 business days'],
  ['2', 'Standing Desk', 'On-site inspection with SLA refund', 'Within 48 hours'],
  ['3', 'Monitor Arm', 'Refund without return shipping', 'Same day'],
];

function buildTableHtml(rows: string[][]): string {
  return `<table><thead><tr>${rows[0]
    .map((c) => `<th>${c}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .slice(1)
    .map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

export function ContentDemo() {
  const isEn = useLocale() === 'en';
  const [input, setInput] = useState(isEn ? DIRTY_SAMPLE_EN : DIRTY_SAMPLE_ZH);
  const [sanitized, setSanitized] = useState('');
  const [totalWidth, setTotalWidth] = useState(553);

  useEffect(() => {
    setInput(isEn ? DIRTY_SAMPLE_EN : DIRTY_SAMPLE_ZH);
    setSanitized('');
  }, [isEn]);

  const tableRows = isEn ? TABLE_ROWS_EN : TABLE_ROWS_ZH;
  const tableHtml = useMemo(() => buildTableHtml(tableRows), [tableRows]);

  const verdicts = useMemo(
    () => ({
      isHtml: isHtml(input),
      isMarkdown: isMarkdown(input),
      isBlockContent: isBlockContent(input),
      containsDisguisedMarkdown: containsDisguisedMarkdown(input),
      isHtmlSubstantivelyEmpty: isHtmlSubstantivelyEmpty(input),
    }),
    [input],
  );

  const widths = useMemo(() => calculateTableColumnWidths(tableRows, totalWidth), [tableRows, totalWidth]);
  const injectedHtml = useMemo(() => injectTableWidthsToHtml(tableHtml, totalWidth), [tableHtml, totalWidth]);
  const mergedInjectedHtml = useMemo(
    () => injectTableWidthsToHtml(MERGED_TABLE_HTML, totalWidth),
    [totalWidth],
  );

  return (
    <DemoCard
      id="content"
      entry="/content"
      title={isEn ? 'Detection & Sanitization' : '形态判定与清洗'}
      description={
        isEn ? (
          <>
            Pure, zero-React utilities for content shape detection (<code>isHtml</code> /{' '}
            <code>isMarkdown</code> / <code>isBlockContent</code>), allow-list HTML sanitization,
            and density-based A4 table column allocation.
          </>
        ) : (
          <>
            判定一段文本「是什么形态」（isHtml / isMarkdown / isBlockContent）、
            白名单清洗 HTML（script / iframe / 事件属性一律剥离），以及
            A4 版心表格列宽智能分配。全部为纯函数，窄体调用方（脚本 / Edge）零依赖可用。
          </>
        )
      }
    >
      <div className="demo-sub">
        {isEn ? '① Shape detection (live)' : '① 形态判定（随输入实时变化）'}
      </div>
      <div className="chips">
        {(
          [
            ['isHtml', verdicts.isHtml],
            ['isMarkdown', verdicts.isMarkdown],
            ['isBlockContent', verdicts.isBlockContent],
            ['containsDisguisedMarkdown', verdicts.containsDisguisedMarkdown],
            ['isHtmlSubstantivelyEmpty', verdicts.isHtmlSubstantivelyEmpty],
          ] as const
        ).map(([name, value]) => (
          <span key={name} className={`chip${value ? ' ok' : ''}`}>
            {name}: <b>{String(value)}</b>
          </span>
        ))}
      </div>

      <SplitPanes
        label={isEn ? 'Sanitize input and output' : '清洗输入输出'}
        panes={[
          {
            id: 'input',
            label: isEn ? 'Input' : '输入',
            className: 'demo-io-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn ? 'Input (contains unsafe HTML, editable)' : '输入（含危险载荷，可编辑）'}
                </span>
                <textarea
                  id="content-input"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setSanitized('');
                  }}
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
                <span className="pane-label">
                  {isEn ? 'sanitizeHtml output' : 'sanitizeHtml 输出'}
                </span>
                <pre className="code-out">
                  {sanitized ||
                    (isEn
                      ? 'Click "Run sanitizeHtml" to apply allow-list cleaning'
                      : '点击「sanitizeHtml 清洗」执行白名单清洗')}
                </pre>
              </>
            ),
          },
        ]}
      />
      <div className="demo-controls demo-actions">
        <button className="btn primary" onClick={() => setSanitized(sanitizeHtml(input))}>
          {isEn ? 'Run sanitizeHtml' : 'sanitizeHtml 清洗'}
        </button>
      </div>

      <div className="demo-sub">
        {isEn
          ? '② Table column width allocation (calculateTableColumnWidths)'
          : '② 表格列宽智能分配（calculateTableColumnWidths）'}
      </div>
      <div className="range-row">
        <label htmlFor="table-width">{isEn ? 'Total table width' : '表格总宽度'}</label>
        <input
          id="table-width"
          type="range"
          min={400}
          max={800}
          step={10}
          value={totalWidth}
          onChange={(e) => setTotalWidth(Number(e.target.value))}
        />
        <span className="range-value">{totalWidth}px</span>
      </div>
      <div className="chips">
        {widths.map((w, i) => (
          <span key={i} className="chip">
            {isEn ? `Col ${i + 1}:` : `第 ${i + 1} 列:`} <b>{w}px</b>
          </span>
        ))}
      </div>

      <div className="table-preview-wrap">
        <span className="pane-label">
          {isEn ? 'Rendered preview (updates with slider)' : '渲染预览（列宽随总宽度实时变化）'}
        </span>
        <div className="table-preview" style={{ width: totalWidth, maxWidth: '100%' }}>
          <table style={{ tableLayout: 'fixed', width: '100%', borderCollapse: 'collapse' }}>
            <colgroup>
              {widths.map((w, i) => (
                <col key={i} style={{ width: w }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {tableRows[0].map((c, i) => (
                  <th key={i}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.slice(1).map((row, ri) => (
                <tr key={ri}>
                  {row.map((c, ci) => (
                    <td key={ci}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <pre className="code-out demo-code-inline">{injectedHtml}</pre>

      <div className="demo-sub">
        {isEn
          ? '③ Merged cell sample (colspan / rowspan / multiple tbody)'
          : '③ 合并单元格样例（colspan / rowspan / 多行组）'}
      </div>
      <div className="table-preview-wrap">
        <div className="table-preview" style={{ width: totalWidth, maxWidth: '100%' }}>
          <div dangerouslySetInnerHTML={{ __html: mergedInjectedHtml }} />
        </div>
      </div>
      <pre className="code-out demo-code-inline">{mergedInjectedHtml}</pre>

      <p className="demo-note">
        {isEn
          ? 'Sanitization strips scripts, iframes, and inline event handlers while adding target="_blank" and rel="noopener noreferrer" to links. Column widths allocate proportionally by content density with minimum readable bounds.'
          : '清洗规则：script / iframe / 事件属性（onclick 等）剥离，a 标签自动补 target="_blank" 与 rel="noopener noreferrer"；列宽算法按内容密度与最小宽度约束分配，证据名称等长文本列获得更高权重。合并单元格样例同时覆盖 colspan 表头、rowspan 跨行与多个 tbody 行组。'}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-content"
          title={isEn ? 'Code reference' : '代码参考'}
          summary={
            isEn
              ? 'Minimal usage for sanitizeHtml, shape detection, and table width allocation.'
              : 'sanitizeHtml / 形态判定 / 表格列宽算法的最小用法。'
          }
        >
          <CodeSample label="/content" code={SNIPPETS.content} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default ContentDemo;
