/**
 * DocxMarkdownProjection — 将 Word HTML 投影渲染为 Markdown + 结构化富表格视图
 *
 * 归属于 `/markdown` 入口（消费 `MarkdownContent` 与 `/convert` 投影纯函数），
 * 确保 `/docx` 子入口保持零 `react-markdown` / `remark-gfm` / `turndown` 耦合。
 */

import * as React from 'react';
import {
  projectDocxHtmlToMarkdown,
  type DocxRichRow,
  type DocxRichTable,
} from '../convert/docx-projection';
import { MarkdownContent } from './MarkdownContent';
import type { CustomTagProps } from './types';

export interface DocxMarkdownProjectionProps {
  html: string;
  emptyText?: string;
  className?: string;
  testId?: string;
}

function RichTableView({ table, nested = false }: { table: DocxRichTable; nested?: boolean }) {
  const headerRows = table.rows.filter((r) => r.isHeaderRow);
  const bodyRows = table.rows.filter((r) => !r.isHeaderRow);

  const renderRow = (row: DocxRichRow, rKey: string) => (
    <tr key={rKey}>
      {row.cells.map((cell, cIdx) => {
        const Tag = cell.isHeader ? 'th' : 'td';
        const style: React.CSSProperties = {
          textAlign: cell.align,
          backgroundColor: cell.bg,
          color: cell.color,
          fontWeight: cell.bold ? 600 : undefined,
        };
        return (
          <Tag
            key={cIdx}
            colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
            rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
            style={style}
          >
            {cell.lines.map((line, lIdx) => (
              <div key={lIdx} className="tk-docx-rich-cell-line">
                {line}
              </div>
            ))}
            {cell.nestedTables?.map((nt, nIdx) => (
              <RichTableView key={nIdx} table={nt} nested />
            ))}
          </Tag>
        );
      })}
    </tr>
  );

  const tableEl = (
    <table className={nested ? 'tk-docx-rich-table tk-docx-rich-table-nested' : 'tk-docx-rich-table'}>
      {table.colWidthsPct && table.colWidthsPct.length > 0 && (
        <colgroup>
          {table.colWidthsPct.map((w, i) => (
            <col key={i} style={{ width: `${w}%` }} />
          ))}
        </colgroup>
      )}
      {headerRows.length > 0 && (
        <thead>{headerRows.map((r, i) => renderRow(r, `h-${i}`))}</thead>
      )}
      {bodyRows.length > 0 && (
        <tbody>{bodyRows.map((r, i) => renderRow(r, `b-${i}`))}</tbody>
      )}
    </table>
  );

  if (nested) return tableEl;
  return <div className="tk-docx-rich-table-wrap">{tableEl}</div>;
}

const PROJECTION_TAGS = ['align-block', 'docx-table'];

export function DocxMarkdownProjection({
  html,
  emptyText = '暂无可展示的正文内容',
  className = '',
  testId = 'docx-markdown-projection',
}: DocxMarkdownProjectionProps) {
  const projected = React.useMemo(() => projectDocxHtmlToMarkdown(html), [html]);

  const customTagComponents = React.useMemo(
    () => ({
      'align-block': ({ attributes, children }: CustomTagProps) => (
        <div
          style={{
            textAlign: attributes.dir === 'right' ? 'right' : 'center',
            margin: '6px 0',
          }}
        >
          {children}
        </div>
      ),
      'docx-table': ({ attributes }: CustomTagProps) => {
        const tbl = projected.tables[attributes.id || ''];
        if (!tbl) return null;
        return <RichTableView table={tbl} />;
      },
    }),
    [projected.tables],
  );

  return (
    <div
      className={`tk-docx-projection ${className}`.trim()}
      data-testid={testId}
    >
      <MarkdownContent
        content={projected.markdown || emptyText}
        customTags={PROJECTION_TAGS}
        customTagComponents={customTagComponents}
        paragraphTag="div"
      />
    </div>
  );
}

export default DocxMarkdownProjection;
