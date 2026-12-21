/**
 * EditorToolbar — 标准纯净富文本格式化工具栏组件
 *
 * 职责：提供所见即所得编辑器顶部格式控制（基础排版、文字颜色、文本高亮、
 * 标题、对齐、列表、表格与行列控制、撤销重做等）。
 *
 * 架构规范：
 *   1. 零外部 UI 框架依赖，图标使用纯原生内联 SVG；
 *   2. 样式完全消费随包 `--tk-*` 设计 Token，宿主零配置即享统一风格；
 *   3. 原生内置 ColorPicker，打通文字颜色（如核对提醒标红）与高亮标记；
 *   4. 支持 `extraActions` 业务插槽与 React Portal 灵活挂载；
 *   5. 按类别折叠（`collapsible` 默认 true）：文字样式、标题层级、对齐方式、
 *      列表与引用各折叠为单个触发按钮（ToolbarMenuGroup），显著降低工具栏
 *      整体宽度以适配窄屏；菜单项常驻 DOM（关闭时 hidden），宿主基于
 *      data-testid 的选择器与容器级变体隐藏逻辑不受影响；传 `collapsible={false}`
 *      恢复全量平铺按钮；
 *   6. 响应式与超宽自适应：
 *      - 默认单行滚动模式 (multiline=false)：格式按钮独立水平平滑横滑，右侧 extraActions 常驻吸附，绝不被挤出视口；
 *      - 多行折行模式 (multiline=true)：按语义化按钮组 (tk-toolbar-group) 整组折行，杜绝单个按钮破碎换行。
 */
import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/core';
import {
  IconBold,
  IconItalic,
  IconStrike,
  IconCode,
  IconH1,
  IconH2,
  IconH3,
  IconAlignLeft,
  IconAlignCenter,
  IconAlignRight,
  IconListBullet,
  IconListOrdered,
  IconBlockquote,
  IconTable,
  IconPalette,
  IconHighlighter,
  IconMinus,
  IconUndo,
  IconRedo,
  IconArrowUp,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconTrash,
} from './icons';
import { ColorPicker } from './ColorPicker';
import { ToolbarMenuGroup, type FormatAction } from './ToolbarMenuGroup';
import type { ColorOption } from './colors';

/**
 * 工具栏可裁剪项（与按钮 data-testid 后缀一致）：
 * - 文字样式：bold / italic / strike / code
 * - 颜色与高亮：color-text / color-highlight
 * - 标题层级：h1 / h2 / h3
 * - 对齐方式：align-left / align-center / align-right
 * - 列表与引用：bullet / ordered / blockquote
 * - 表格与分割线：table / hr
 * - 历史撤销重做：undo / redo
 */
export type EditorToolbarItem =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'color-text'
  | 'color-highlight'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'bullet'
  | 'ordered'
  | 'blockquote'
  | 'table'
  | 'hr'
  | 'undo'
  | 'redo';

export interface EditorToolbarProps {
  editor: Editor;
  extraActions?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  dataTestId?: string;
  textColors?: ColorOption[];
  highlightColors?: ColorOption[];
  btnActiveClass?: string;
  /**
   * 是否采用多行自适应折行排版（默认 false 为单行平滑横向滚动）
   * - false: 单行模式，格式按钮在窄屏下平滑横滑，右侧 extraActions 吸附常驻不被挤走；
   * - true: 多行自适应折行，按语义化功能组 (tk-toolbar-group) 整组换行，整洁紧凑。
   */
  multiline?: boolean;
  /**
   * 是否将按类别功能组折叠为单按钮菜单（默认 true）。
   * - true: 文字样式（加粗/斜体/删除线/行内代码）、标题层级、对齐方式、
   *   列表与引用各折叠为单个触发按钮，降低工具栏整体宽度适配窄屏；
   * - false: 全量平铺展开所有格式按钮（旧版布局）。
   */
  collapsible?: boolean;
  /**
   * 按项裁剪工具栏按钮（键名与按钮 data-testid 后缀一致，如 'code'、'table'）。
   * 被隐藏的项不渲染；组内按钮全部隐藏时不渲染该组（含折叠触发器）及多余分割线。
   */
  hiddenItems?: EditorToolbarItem[];
}

interface FormatButtonProps {
  action: FormatAction;
  disabled?: boolean;
  btnClass: (active: boolean) => string;
}

/** 平铺模式下的单个格式按钮（折叠模式由 ToolbarMenuGroup 内部复用同构 markup） */
function FormatButton({ action, disabled = false, btnClass }: FormatButtonProps) {
  return (
    <button
      type="button"
      title={action.title}
      disabled={disabled}
      data-testid={`toolbar-btn-${action.key}`}
      onClick={action.onClick}
      className={btnClass(action.active)}
    >
      {action.icon}
    </button>
  );
}

export function EditorToolbar({
  editor,
  extraActions,
  disabled = false,
  className = '',
  dataTestId,
  textColors,
  highlightColors,
  btnActiveClass,
  multiline = false,
  collapsible = true,
  hiddenItems = [],
}: EditorToolbarProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || (editor as any).isDestroyed) return;
    if (typeof editor.on !== 'function') return;

    const handleUpdate = () => {
      setTick((v) => (v + 1) % 1_000_000);
    };

    editor.on('transaction', handleUpdate);
    editor.on('selectionUpdate', handleUpdate);

    return () => {
      if (typeof editor.off === 'function') {
        editor.off('transaction', handleUpdate);
        editor.off('selectionUpdate', handleUpdate);
      }
    };
  }, [editor]);

  if (!editor) return null;

  const isBold = editor.isActive('bold');
  const isItalic = editor.isActive('italic');
  const isStrike = editor.isActive('strike');
  const isCode = editor.isActive('code');
  const isH1 = editor.isActive('heading', { level: 1 });
  const isH2 = editor.isActive('heading', { level: 2 });
  const isH3 = editor.isActive('heading', { level: 3 });
  const isAlignLeft = editor.isActive({ textAlign: 'left' });
  const isAlignCenter = editor.isActive({ textAlign: 'center' });
  const isAlignRight = editor.isActive({ textAlign: 'right' });
  const isBulletList = editor.isActive('bulletList');
  const isOrderedList = editor.isActive('orderedList');
  const isBlockquote = editor.isActive('blockquote');
  const isTableActive = editor.isActive('table');

  const activeTailwind = btnActiveClass ?? 'bg-amber-100 dark:bg-amber-900/50';
  const btnClass = (active: boolean) =>
    `tk-toolbar-btn ${active ? `tk-toolbar-btn--active ${activeTailwind}` : ''}`;

  const modeClass = multiline ? 'tk-toolbar--wrap' : 'tk-toolbar--scroll';

  // ── 1. 基础字形格式组（加粗 / 斜体 / 删除线 / 行内代码）────────────────────
  const textStyleActions: FormatAction[] = [
    {
      key: 'bold',
      title: '加粗 (Ctrl+B)',
      icon: <IconBold />,
      active: isBold,
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      key: 'italic',
      title: '斜体 (Ctrl+I)',
      icon: <IconItalic />,
      active: isItalic,
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      key: 'strike',
      title: '删除线',
      icon: <IconStrike />,
      active: isStrike,
      onClick: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      key: 'code',
      title: '行内代码',
      icon: <IconCode />,
      active: isCode,
      onClick: () => editor.chain().focus().toggleCode().run(),
    },
  ];

  // ── 2. 标题层级组（H1 / H2 / H3）──────────────────────────────────────────
  const headingActions: FormatAction[] = [
    {
      key: 'h1',
      title: '一级标题',
      icon: <IconH1 />,
      active: isH1,
      onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      key: 'h2',
      title: '二级标题',
      icon: <IconH2 />,
      active: isH2,
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      key: 'h3',
      title: '三级标题',
      icon: <IconH3 />,
      active: isH3,
      onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
  ];
  const headingTriggerIcon = isH1 ? <IconH1 /> : isH2 ? <IconH2 /> : isH3 ? <IconH3 /> : <IconH1 />;

  // ── 3. 对齐方式组（左 / 中 / 右）──────────────────────────────────────────
  const alignActions: FormatAction[] = [
    {
      key: 'align-left',
      title: '左对齐',
      icon: <IconAlignLeft />,
      active: isAlignLeft,
      onClick: () => (editor.chain().focus() as any).setTextAlign?.('left')?.run?.(),
    },
    {
      key: 'align-center',
      title: '居中对齐',
      icon: <IconAlignCenter />,
      active: isAlignCenter,
      onClick: () => (editor.chain().focus() as any).setTextAlign?.('center')?.run?.(),
    },
    {
      key: 'align-right',
      title: '右对齐',
      icon: <IconAlignRight />,
      active: isAlignRight,
      onClick: () => (editor.chain().focus() as any).setTextAlign?.('right')?.run?.(),
    },
  ];
  const alignTriggerIcon = isAlignCenter
    ? <IconAlignCenter />
    : isAlignRight
      ? <IconAlignRight />
      : <IconAlignLeft />;

  // ── 4. 列表与引用组（无序 / 有序 / 引用块）────────────────────────────────
  const listActions: FormatAction[] = [
    {
      key: 'bullet',
      title: '无序列表',
      icon: <IconListBullet />,
      active: isBulletList,
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      key: 'ordered',
      title: '有序列表',
      icon: <IconListOrdered />,
      active: isOrderedList,
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      key: 'blockquote',
      title: '引用块',
      icon: <IconBlockquote />,
      active: isBlockquote,
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];

  // ── 按钮裁剪：按 hiddenItems 过滤，整组全隐藏时不渲染该组及多余分割线 ──
  const itemVisible = (key: EditorToolbarItem) => !hiddenItems.includes(key);
  const visibleTextStyleActions = textStyleActions.filter((action) =>
    itemVisible(action.key as EditorToolbarItem),
  );
  const visibleHeadingActions = headingActions.filter((action) =>
    itemVisible(action.key as EditorToolbarItem),
  );
  const visibleAlignActions = alignActions.filter((action) =>
    itemVisible(action.key as EditorToolbarItem),
  );
  const visibleListActions = listActions.filter((action) =>
    itemVisible(action.key as EditorToolbarItem),
  );
  const showTextStyle = visibleTextStyleActions.length > 0;
  const showHeading = visibleHeadingActions.length > 0;
  const showAlign = visibleAlignActions.length > 0;
  const showList = visibleListActions.length > 0;
  const showColorText = itemVisible('color-text');
  const showColorHighlight = itemVisible('color-highlight');
  const showColorGroup = showColorText || showColorHighlight;
  const showTable = itemVisible('table');
  const showHr = itemVisible('hr');
  const showTableGroup = showTable || showHr;
  const showUndo = itemVisible('undo');
  const showRedo = itemVisible('redo');
  const showHistory = showUndo || showRedo;

  const renderGroup = (
    label: string,
    actions: FormatAction[],
    triggerTestId: string,
    triggerIcon: React.ReactNode,
  ) =>
    collapsible ? (
      <ToolbarMenuGroup
        label={label}
        triggerTestId={triggerTestId}
        triggerIcon={triggerIcon}
        actions={actions}
        disabled={disabled}
        btnActiveClass={activeTailwind}
      />
    ) : (
      <div className="tk-toolbar-group" role="group" aria-label={label}>
        {actions.map((action) => (
          <FormatButton key={action.key} action={action} disabled={disabled} btnClass={btnClass} />
        ))}
      </div>
    );

  // 可见功能段：分割线仅在相邻可见段之间渲染，裁剪后不出现空组或连续分割线
  const sections: { key: string; node: React.ReactNode }[] = [];

  if (showTextStyle || showColorGroup) {
    sections.push({
      key: 'style',
      node: (
        <>
          {showTextStyle && renderGroup('文字样式', visibleTextStyleActions, 'toolbar-menu-text-style', <IconBold />)}
          {showColorGroup && (
            <div className="tk-toolbar-group" role="group" aria-label="颜色与高亮">
              {showColorText && (
                <ColorPicker
                  editor={editor}
                  type="text"
                  title="文字颜色"
                  disabled={disabled}
                  colors={textColors}
                  trigger={<IconPalette />}
                />
              )}
              {showColorHighlight && (
                <ColorPicker
                  editor={editor}
                  type="highlight"
                  title="文本高亮"
                  disabled={disabled}
                  colors={highlightColors}
                  trigger={<IconHighlighter />}
                />
              )}
            </div>
          )}
        </>
      ),
    });
  }

  if (showHeading) {
    sections.push({
      key: 'heading',
      node: renderGroup('标题层级', visibleHeadingActions, 'toolbar-menu-heading', headingTriggerIcon),
    });
  }

  if (showAlign) {
    sections.push({
      key: 'align',
      node: renderGroup('对齐方式', visibleAlignActions, 'toolbar-menu-align', alignTriggerIcon),
    });
  }

  if (showList) {
    sections.push({
      key: 'list',
      node: renderGroup('列表与引用', visibleListActions, 'toolbar-menu-list', <IconListBullet />),
    });
  }

  if (showTableGroup) {
    sections.push({
      key: 'table',
      node: (
        <div className="tk-toolbar-group" role="group" aria-label="表格与分割线">
          {showTable && (
            <button
              type="button"
              title={isTableActive ? '当前已在表格中' : '插入表格 (3x3)'}
              disabled={disabled}
              data-testid="toolbar-btn-table"
              onClick={() => {
                if (!isTableActive) {
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run();
                }
              }}
              className={btnClass(isTableActive)}
            >
              <IconTable />
            </button>
          )}

          {showTable && isTableActive && (
            <div className="tk-toolbar-table-actions" data-testid="toolbar-table-actions">
              <button
                type="button"
                title="上方插入行"
                onClick={() => editor.chain().focus().addRowBefore().run()}
                className="tk-toolbar-mini-btn"
              >
                <IconArrowUp />
              </button>
              <button
                type="button"
                title="下方插入行"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className="tk-toolbar-mini-btn"
              >
                <IconArrowDown />
              </button>
              <button
                type="button"
                title="左侧插入列"
                onClick={() => editor.chain().focus().addColumnBefore().run()}
                className="tk-toolbar-mini-btn"
              >
                <IconArrowLeft />
              </button>
              <button
                type="button"
                title="右侧插入列"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className="tk-toolbar-mini-btn"
              >
                <IconArrowRight />
              </button>
              <button
                type="button"
                title="删除表格"
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="tk-toolbar-mini-btn tk-toolbar-mini-btn--danger"
              >
                <IconTrash />
              </button>
            </div>
          )}

          {showHr && (
            <button
              type="button"
              title="插入分割线"
              disabled={disabled}
              data-testid="toolbar-btn-hr"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className={btnClass(false)}
            >
              <IconMinus />
            </button>
          )}
        </div>
      ),
    });
  }

  if (showHistory) {
    sections.push({
      key: 'history',
      node: (
        <div className="tk-toolbar-group" role="group" aria-label="历史撤销重做">
          {showUndo && (
            <button
              type="button"
              title="撤销 (Ctrl+Z)"
              disabled={disabled || !editor.can().undo()}
              data-testid="toolbar-btn-undo"
              onClick={() => editor.chain().focus().undo().run()}
              className={btnClass(false)}
            >
              <IconUndo />
            </button>
          )}

          {showRedo && (
            <button
              type="button"
              title="重做 (Ctrl+Y)"
              disabled={disabled || !editor.can().redo()}
              data-testid="toolbar-btn-redo"
              onClick={() => editor.chain().focus().redo().run()}
              className={btnClass(false)}
            >
              <IconRedo />
            </button>
          )}
        </div>
      ),
    });
  }

  return (
    <div
      data-testid={dataTestId || 'editor-toolbar'}
      className={`tk-toolbar ${modeClass} ${className}`.trim()}
      role="toolbar"
      aria-label="富文本格式工具栏"
    >
      <div className="tk-toolbar-scroll-container">
        <div className="tk-toolbar-inner">
          {sections.map((section, index) => (
            <React.Fragment key={section.key}>
              {index > 0 && <div className="tk-toolbar-divider" />}
              {section.node}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* 右侧扩展操作插槽（常驻吸附，不被滚走） */}
      {extraActions && <div className="tk-toolbar-extra">{extraActions}</div>}
    </div>
  );
}
