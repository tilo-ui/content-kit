/**
 * editor-toolbar.spec.tsx — EditorToolbar 与 ColorPicker 单元测试
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { EditorToolbar, ColorPicker } from '../src/editor';

function createMockEditor(overrides: Record<string, any> = {}) {
  const listeners: Record<string, Function[]> = {};
  const chainMock = {
    focus: vi.fn().mockReturnThis(),
    toggleBold: vi.fn().mockReturnThis(),
    toggleItalic: vi.fn().mockReturnThis(),
    toggleStrike: vi.fn().mockReturnThis(),
    toggleCode: vi.fn().mockReturnThis(),
    toggleHeading: vi.fn().mockReturnThis(),
    setTextAlign: vi.fn().mockReturnThis(),
    toggleBulletList: vi.fn().mockReturnThis(),
    toggleOrderedList: vi.fn().mockReturnThis(),
    toggleBlockquote: vi.fn().mockReturnThis(),
    insertTable: vi.fn().mockReturnThis(),
    addRowBefore: vi.fn().mockReturnThis(),
    addRowAfter: vi.fn().mockReturnThis(),
    addColumnBefore: vi.fn().mockReturnThis(),
    addColumnAfter: vi.fn().mockReturnThis(),
    deleteTable: vi.fn().mockReturnThis(),
    setHorizontalRule: vi.fn().mockReturnThis(),
    setColor: vi.fn().mockReturnThis(),
    unsetColor: vi.fn().mockReturnThis(),
    toggleHighlight: vi.fn().mockReturnThis(),
    unsetHighlight: vi.fn().mockReturnThis(),
    undo: vi.fn().mockReturnThis(),
    redo: vi.fn().mockReturnThis(),
    run: vi.fn().mockReturnValue(true),
  };

  const editor: any = {
    isActive: vi.fn().mockReturnValue(false),
    can: vi.fn().mockReturnValue({ undo: () => true, redo: () => true }),
    chain: vi.fn().mockReturnValue(chainMock),
    on: vi.fn((event: string, fn: Function) => {
      listeners[event] = listeners[event] || [];
      listeners[event].push(fn);
      return editor;
    }),
    off: vi.fn((event: string, fn: Function) => {
      listeners[event] = (listeners[event] || []).filter((cb) => cb !== fn);
      return editor;
    }),
    emit: (event: string, ...args: any[]) => {
      (listeners[event] || []).forEach((cb) => cb(...args));
    },
    ...overrides,
  };

  return editor;
}

describe('EditorToolbar', () => {
  it('正确渲染全套格式化按钮与颜色设置入口', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    expect(screen.getByTestId('editor-toolbar')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-bold')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-italic')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-strike')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-code')).toBeTruthy();

    // 颜色与高亮设置入口
    expect(screen.getByTitle('文字颜色')).toBeTruthy();
    expect(screen.getByTitle('文本高亮')).toBeTruthy();

    // 标题与对齐
    expect(screen.getByTestId('toolbar-btn-h1')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-h2')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-h3')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-align-left')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-align-center')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-align-right')).toBeTruthy();

    // 列表与表格
    expect(screen.getByTestId('toolbar-btn-bullet')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-ordered')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-blockquote')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-table')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-hr')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-undo')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-redo')).toBeTruthy();
  });

  it('点击加粗按钮触发 toggleBold', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    fireEvent.click(screen.getByTestId('toolbar-btn-bold'));
    expect(editor.chain().focus().toggleBold().run).toHaveBeenCalled();
  });

  it('文字颜色：打开色板选择鲜红触发 setColor', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    const colorTrigger = screen.getByTitle('文字颜色');
    fireEvent.click(colorTrigger);

    // 色板展开，点击警示鲜红
    const redBtn = screen.getByTitle('警示鲜红');
    expect(redBtn).toBeTruthy();
    fireEvent.click(redBtn);

    expect(editor.chain().focus().setColor).toHaveBeenCalledWith('#ef4444');
  });

  it('文字颜色：点击恢复默认触发 unsetColor', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    fireEvent.click(screen.getByTitle('文字颜色'));
    const clearBtn = screen.getByTitle('恢复默认文字颜色');
    fireEvent.click(clearBtn);

    expect(editor.chain().focus().unsetColor).toHaveBeenCalled();
  });

  it('文本高亮：打开色板选择荧光黄触发 toggleHighlight，重置触发 unsetHighlight', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    fireEvent.click(screen.getByTitle('文本高亮'));
    const yellowBtn = screen.getByTitle('荧光黄');
    fireEvent.click(yellowBtn);

    expect(editor.chain().focus().toggleHighlight).toHaveBeenCalledWith({ color: '#fef08a' });

    // 再次点击打开并清除
    fireEvent.click(screen.getByTitle('文本高亮'));
    const clearBtn = screen.getByTitle('清除文本高亮');
    fireEvent.click(clearBtn);

    expect(editor.chain().focus().unsetHighlight).toHaveBeenCalled();
  });

  it('表格激活状态下展开表格行列操作按钮条', () => {
    const editor = createMockEditor({
      isActive: (name: string) => name === 'table',
    });
    render(<EditorToolbar editor={editor} />);

    expect(screen.getByTestId('toolbar-table-actions')).toBeTruthy();
    const addRowBeforeBtn = screen.getByTitle('上方插入行');
    fireEvent.click(addRowBeforeBtn);
    expect(editor.chain().focus().addRowBefore().run).toHaveBeenCalled();

    const deleteTableBtn = screen.getByTitle('删除表格');
    fireEvent.click(deleteTableBtn);
    expect(editor.chain().focus().deleteTable().run).toHaveBeenCalled();
  });

  it('disabled 态下禁用所有控制按钮', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} disabled={true} />);

    expect(screen.getByTestId('toolbar-btn-bold').hasAttribute('disabled')).toBe(true);
    expect(screen.getByTitle('文字颜色').hasAttribute('disabled')).toBe(true);
    expect(screen.getByTitle('文本高亮').hasAttribute('disabled')).toBe(true);
  });

  it('默认采用单行平滑滚动排版模式 (tk-toolbar--scroll)', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    const toolbar = screen.getByTestId('editor-toolbar');
    expect(toolbar.className).toContain('tk-toolbar--scroll');
    expect(toolbar.querySelector('.tk-toolbar-scroll-container')).toBeTruthy();
    expect(toolbar.querySelectorAll('.tk-toolbar-group').length).toBeGreaterThan(0);
  });

  it('设置 multiline={true} 时采用多行自适应折行模式 (tk-toolbar--wrap)', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} multiline={true} />);

    const toolbar = screen.getByTestId('editor-toolbar');
    expect(toolbar.className).toContain('tk-toolbar--wrap');
  });

  it('渲染 extraActions 右侧常驻插槽', () => {
    const editor = createMockEditor();
    render(
      <EditorToolbar
        editor={editor}
        extraActions={<button data-testid="save-btn">保存文书</button>}
      />
    );

    const extra = screen.getByTestId('editor-toolbar').querySelector('.tk-toolbar-extra');
    expect(extra).toBeTruthy();
    expect(screen.getByTestId('save-btn')).toBeTruthy();
  });

  it('默认按类别折叠：四类功能组渲染为单按钮菜单，菜单项常驻 DOM（关闭时隐藏）', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    expect(screen.getByTestId('toolbar-menu-text-style')).toBeTruthy();
    expect(screen.getByTestId('toolbar-menu-heading')).toBeTruthy();
    expect(screen.getByTestId('toolbar-menu-align')).toBeTruthy();
    expect(screen.getByTestId('toolbar-menu-list')).toBeTruthy();

    // 菜单项常驻工具栏 DOM（保证宿主 data-testid 选择器仍可命中），但面板处于 hidden 态
    const menu = document.getElementById('toolbar-menu-text-style-menu');
    expect(menu).toBeTruthy();
    expect(menu?.hasAttribute('hidden')).toBe(true);

    // 点击触发器展开菜单
    fireEvent.click(screen.getByTestId('toolbar-menu-text-style'));
    expect(screen.getByTestId('toolbar-menu-text-style').getAttribute('aria-expanded')).toBe('true');
    expect(menu?.hasAttribute('hidden')).toBe(false);

    // 点击菜单项触发操作并自动收起
    fireEvent.click(screen.getByTestId('toolbar-btn-bold'));
    expect(editor.chain().focus().toggleBold().run).toHaveBeenCalled();
    expect(screen.getByTestId('toolbar-menu-text-style').getAttribute('aria-expanded')).toBe('false');
  });

  it('点击菜单外部区域自动收起菜单', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    fireEvent.click(screen.getByTestId('toolbar-menu-heading'));
    expect(screen.getByTestId('toolbar-menu-heading').getAttribute('aria-expanded')).toBe('true');

    fireEvent.mouseDown(document.body);
    expect(screen.getByTestId('toolbar-menu-heading').getAttribute('aria-expanded')).toBe('false');
  });

  it('折叠菜单面板通过 Portal 挂载到 document.body，避免被祖先 translate/transform 偏移', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} />);

    const menu = document.getElementById('toolbar-menu-text-style-menu');
    expect(menu).toBeTruthy();
    expect(menu?.parentElement).toBe(document.body);

    // 展开后仍能正常执行菜单项并收起
    fireEvent.click(screen.getByTestId('toolbar-menu-text-style'));
    expect(menu?.hasAttribute('hidden')).toBe(false);
    fireEvent.click(screen.getByTestId('toolbar-btn-bold'));
    expect(editor.chain().focus().toggleBold().run).toHaveBeenCalled();
    expect(menu?.hasAttribute('hidden')).toBe(true);
  });

  it('collapsible={false} 时全量平铺按钮且不渲染折叠触发器', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} collapsible={false} />);

    expect(screen.queryByTestId('toolbar-menu-text-style')).toBeNull();
    expect(screen.queryByTestId('toolbar-menu-align')).toBeNull();
    expect(screen.getByTestId('toolbar-btn-bold')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-align-center')).toBeTruthy();
  });

  it('hiddenItems 裁剪指定按钮并自动收起空组与多余分割线（平铺模式）', () => {
    const editor = createMockEditor();
    const { container } = render(
      <EditorToolbar
        editor={editor}
        collapsible={false}
        hiddenItems={['code', 'color-text', 'color-highlight', 'table']}
      />,
    );

    expect(screen.queryByTestId('toolbar-btn-code')).toBeNull();
    expect(screen.queryByTitle('文字颜色')).toBeNull();
    expect(screen.queryByTitle('文本高亮')).toBeNull();
    expect(screen.queryByTestId('toolbar-btn-table')).toBeNull();
    // 同组其余按钮保留
    expect(screen.getByTestId('toolbar-btn-bold')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-hr')).toBeTruthy();
    // 整组隐藏后不渲染空组
    expect(container.querySelector('[aria-label="颜色与高亮"]')).toBeNull();
    // 可见功能段：文字样式、标题、对齐、列表、表格(仅分割线)、历史 = 6 段 → 5 条分割线
    expect(container.querySelectorAll('.tk-toolbar-divider').length).toBe(5);
  });

  it('collapsible 模式下 hiddenItems 过滤折叠菜单项，整组裁剪时不渲染触发器', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} hiddenItems={['bold', 'italic', 'strike', 'code']} />);

    expect(screen.queryByTestId('toolbar-menu-text-style')).toBeNull();
    expect(screen.queryByTestId('toolbar-btn-bold')).toBeNull();
    expect(screen.queryByTestId('toolbar-btn-code')).toBeNull();
    expect(screen.getByTestId('toolbar-menu-heading')).toBeTruthy();
    expect(screen.getByTestId('toolbar-btn-h1')).toBeTruthy();
  });

  it('collapsible 模式下 hiddenItems 仅过滤组内指定菜单项', () => {
    const editor = createMockEditor();
    render(<EditorToolbar editor={editor} hiddenItems={['code', 'h3']} />);

    expect(screen.getByTestId('toolbar-menu-text-style')).toBeTruthy();
    expect(screen.queryByTestId('toolbar-btn-code')).toBeNull();
    expect(screen.getByTestId('toolbar-btn-bold')).toBeTruthy();
    expect(screen.getByTestId('toolbar-menu-heading')).toBeTruthy();
    expect(screen.queryByTestId('toolbar-btn-h3')).toBeNull();
    expect(screen.getByTestId('toolbar-btn-h1')).toBeTruthy();
  });

  it('全部按钮裁剪后工具栏不渲染任何按钮与分割线', () => {
    const editor = createMockEditor();
    const { container } = render(
      <EditorToolbar
        editor={editor}
        hiddenItems={[
          'bold',
          'italic',
          'strike',
          'code',
          'color-text',
          'color-highlight',
          'h1',
          'h2',
          'h3',
          'align-left',
          'align-center',
          'align-right',
          'bullet',
          'ordered',
          'blockquote',
          'table',
          'hr',
          'undo',
          'redo',
        ]}
      />,
    );

    expect(container.querySelectorAll('.tk-toolbar-btn').length).toBe(0);
    expect(container.querySelectorAll('.tk-toolbar-divider').length).toBe(0);
  });

  it('选区变动或事务发生时（selectionUpdate / transaction），toolbar 实时同步高亮状态', () => {
    let boldActive = false;
    let italicActive = false;
    const editor = createMockEditor({
      isActive: (name: string) => {
        if (name === 'bold') return boldActive;
        if (name === 'italic') return italicActive;
        return false;
      },
    });

    render(<EditorToolbar editor={editor} />);

    const boldBtn = screen.getByTestId('toolbar-btn-bold');
    const italicBtn = screen.getByTestId('toolbar-btn-italic');

    expect(boldBtn.className).not.toContain('tk-toolbar-btn--active');
    expect(italicBtn.className).not.toContain('tk-toolbar-btn--active');

    // 模拟光标移动到加粗文本
    boldActive = true;
    act(() => {
      editor.emit('selectionUpdate');
    });

    expect(boldBtn.className).toContain('tk-toolbar-btn--active');
    expect(italicBtn.className).not.toContain('tk-toolbar-btn--active');

    // 模拟光标移出加粗并进入斜体文本
    boldActive = false;
    italicActive = true;
    act(() => {
      editor.emit('transaction');
    });

    expect(boldBtn.className).not.toContain('tk-toolbar-btn--active');
    expect(italicBtn.className).toContain('tk-toolbar-btn--active');
  });

  it('导出的样式表正确包含升级后的舒适尺寸规范 (32px 按钮与 44px 工具栏)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const cssPath = path.resolve(__dirname, '../dist/styles.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    // 断言工具栏最小高度 44px 与舒适内边距
    expect(cssContent).toContain('min-height: 44px;');
    expect(cssContent).toContain('padding: 6px 12px;');

    // 断言按钮升级至 32x32px
    expect(cssContent).toContain('width: 32px;');
    expect(cssContent).toContain('height: 32px;');

    // 断言分割线与迷你按钮尺寸
    expect(cssContent).toContain('height: 20px;');
    expect(cssContent).toContain('width: 24px;');
  });
});
