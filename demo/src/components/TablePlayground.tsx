/**
 * TablePlayground — 文档里的可交互表格（中英双语）
 */
import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { createDefaultEditorExtensions } from '@tilo-ui/content-kit/editor';
import { useLocale } from '../i18n';

const INITIAL_TABLE_ZH = `<table colwidth="[180,120,120,160]">
  <thead>
    <tr>
      <th colspan="2">费用项目（合并表头）</th>
      <th>金额</th>
      <th>状态</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td rowspan="2">跨两行</td>
      <td>服务费</td>
      <td>12,800</td>
      <td>已开票</td>
    </tr>
    <tr>
      <td>差旅费</td>
      <td>3,200</td>
      <td>待报销</td>
    </tr>
  </tbody>
</table>`;

const INITIAL_TABLE_EN = `<table colwidth="[180,120,120,160]">
  <thead>
    <tr>
      <th colspan="2">Expense Item (Merged Header)</th>
      <th>Amount</th>
      <th>Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td rowspan="2">Spans 2 rows</td>
      <td>Service Fee</td>
      <td>12,800</td>
      <td>Invoiced</td>
    </tr>
    <tr>
      <td>Travel</td>
      <td>3,200</td>
      <td>Pending</td>
    </tr>
  </tbody>
</table>`;

export function TablePlayground() {
  const isEn = useLocale() === 'en';
  const initialTable = isEn ? INITIAL_TABLE_EN : INITIAL_TABLE_ZH;
  const [revision, setRevision] = useState(0);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createDefaultEditorExtensions({ tableCellMinWidth: 56 }),
    content: initialTable,
    editorProps: {
      attributes: {
        class: 'tk-editor-content table-playground-content',
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(initialTable);
  }, [editor, initialTable]);

  useEffect(() => {
    if (!editor) return;
    const refresh = () => setRevision((value) => value + 1);
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  if (!editor) {
    return (
      <div className="table-playground table-playground--loading">
        {isEn ? 'Loading table…' : '正在载入表格…'}
      </div>
    );
  }

  const canMerge = editor.can().mergeCells();
  const canSplit = editor.can().splitCell();

  return (
    <div className="table-playground" data-revision={revision}>
      <div className="table-playground-head">
        <div>
          <strong>{isEn ? 'Interactive Table' : '表格调整'}</strong>
          <span>
            {isEn
              ? 'Drag borders to resize widths; select adjacent cells to merge or split merged cells back.'
              : '拖动列边把手改列宽；拖选相邻单元格会高亮，可合并；跨行/跨列单元格可拆回。'}
          </span>
        </div>
        <div className="table-playground-actions">
          <button
            type="button"
            className="table-playground-btn"
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            {isEn ? 'Add row' : '加一行'}
          </button>
          <button
            type="button"
            className="table-playground-btn"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            {isEn ? 'Add column' : '加一列'}
          </button>
          <button
            type="button"
            className="table-playground-btn"
            disabled={!canMerge}
            onClick={() => editor.chain().focus().mergeCells().run()}
          >
            {isEn ? 'Merge' : '合并选中'}
          </button>
          <button
            type="button"
            className="table-playground-btn"
            disabled={!canSplit}
            onClick={() => editor.chain().focus().splitCell().run()}
          >
            {isEn ? 'Split' : '拆分单元格'}
          </button>
          <button
            type="button"
            className="table-playground-btn table-playground-btn--ghost"
            onClick={() => {
              editor.commands.setContent(initialTable);
              editor.commands.focus();
            }}
          >
            {isEn ? 'Reset' : '重置'}
          </button>
        </div>
      </div>
      <div className="table-playground-body">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

export default TablePlayground;
