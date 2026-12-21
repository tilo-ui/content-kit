# API 快照：@tilo-ui/content-kit/compat-editor

> 自动生成，请勿手改。刷新：`pnpm api:update`。校验：`pnpm api:check`。

<!-- 类型摘要 sha256:2833079f0422d5c7 -->

## 运行时导出符号

- `CONTENT_KIT_VERSION`
- `ColorPicker`
- `DEFAULT_HIGHLIGHT_COLORS`
- `DEFAULT_TEXT_COLORS`
- `EditorToolbar`
- `ResizableTable`
- `ResizableTableCell`
- `ResizableTableHeader`
- `RichEditor`
- `TABLE_COLUMN_CLICK_EVENT`
- `TableBubbleMenu`
- `USER_TABLE_RESIZE_ORIGIN`
- `VoiceInputButton`
- `createDefaultEditorExtensions`
- `resolveHandleTarget`

## 类型声明（归一化，含本地共享 chunk）

```ts
export { C as CONTENT_KIT_VERSION } from './version.js';
export { U as USER_TABLE_RESIZE_ORIGIN } from './origins.js';
import * as _tiptap_core from '@tiptap/core';
import { Editor } from '@tiptap/core';
import * as _tiptap_extension_table from '@tiptap/extension-table';
import React__default from 'react';
import * as _tiptap_extension_highlight from '@tiptap/extension-highlight';
import * as _tiptap_extension_text_style from '@tiptap/extension-text-style';
import * as _tiptap_extension_text_align from '@tiptap/extension-text-align';
import * as _tiptap_extension_placeholder from '@tiptap/extension-placeholder';
import * as _tiptap_starter_kit from '@tiptap/starter-kit';

interface DefaultEditorExtensionsOptions {
    placeholder?: string;
    tableCellMinWidth?: number;
    headingLevels?: (1 | 2 | 3 | 4 | 5 | 6)[];
}
declare function createDefaultEditorExtensions(options?: DefaultEditorExtensionsOptions): (_tiptap_core.Node<_tiptap_extension_table.TableCellOptions, any> | _tiptap_core.Node<_tiptap_extension_table.TableOptions, any> | _tiptap_core.Extension<_tiptap_starter_kit.StarterKitOptions, any> | _tiptap_core.Extension<_tiptap_extension_placeholder.PlaceholderOptions, any> | _tiptap_core.Extension<_tiptap_extension_text_align.TextAlignOptions, any> | _tiptap_core.Mark<_tiptap_extension_text_style.TextStyleOptions, any> | _tiptap_core.Extension<_tiptap_extension_text_style.ColorOptions, any> | _tiptap_core.Mark<_tiptap_extension_highlight.HighlightOptions, any>)[];

/**
 * colors — 编辑器文字颜色与文本高亮预设常量
 *
 * 职责：提供 EditorToolbar 与 ColorPicker 的通用色板配置。
 * 遵循公文与通用报告排版规范，红色高亮（#ef4444）与 Word 导出及法律核对提醒对齐。
 */
interface ColorOption {
    name: string;
    value: string;
}
/** 常用文字颜色（应用于内容的行内 CSS / HTML 样式，非 UI 主题变量） */
declare const DEFAULT_TEXT_COLORS: ColorOption[];
/** 常用文本高亮颜色（应用于内容的高亮 mark 样式） */
declare const DEFAULT_HIGHLIGHT_COLORS: ColorOption[];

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
type EditorToolbarItem = 'bold' | 'italic' | 'strike' | 'code' | 'color-text' | 'color-highlight' | 'h1' | 'h2' | 'h3' | 'align-left' | 'align-center' | 'align-right' | 'bullet' | 'ordered' | 'blockquote' | 'table' | 'hr' | 'undo' | 'redo';
interface EditorToolbarProps {
    editor: Editor;
    extraActions?: React__default.ReactNode;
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
declare function EditorToolbar({ editor, extraActions, disabled, className, dataTestId, textColors, highlightColors, btnActiveClass, multiline, collapsible, hiddenItems, }: EditorToolbarProps): React__default.JSX.Element | null;

/**
 * VoiceInput — RichEditor 右下角语音输入按钮与内容浮层
 *
 * 设计边界：
 *   1. 传输无关：麦克风采集与识别协议由宿主通过 `VoiceInputAdapter` 注入，
 *      同一份契约同时覆盖流式（多次 `onInterim` 实时出字）与非流式（`stop` 后一次性 `onFinal`）；
 *   2. 按需启用：`RichEditor` 仅在传入 `voiceInput` 配置时渲染本组件，未传时零 DOM、零副作用；
 *   3. 内容展示：录音期间在右下角浮层实时展示中间文本与计时，最终结果以单个事务插入
 *      启动时的光标/选区位置（整段可一次撤销），不破坏编辑历史；
 *   4. 样式完全消费随包 `--tk-*` 变量，零外部 UI/图标依赖。
 */

/** 语音输入按钮状态机 */
type VoiceInputState = 'idle' | 'starting' | 'recording' | 'stopping' | 'error';
/**
 * 语音识别会话回调。
 * 时序契约：成功时调用 `onFinal`（可选后续 `onEnd`）；失败时调用 `onError`；
 * 会话被取消/超时且无结果时调用 `onEnd`。成功/失败后再次调用其余回调会被忽略。
 */
interface VoiceInputHandlers {
    /** 流式中间文本（累计全文，用于浮层实时展示）；非流式接口可不调用 */
    onInterim: (text: string) => void;
    /** 最终识别文本（成功时调用一次，随后 SDK 插入编辑器并复位） */
    onFinal: (text: string) => void;
    /** 识别失败（错误消息会展示在浮层中，随后复位） */
    onError: (error: unknown) => void;
    /** 会话结束通知（成功/失败/取消/超时均可调用；用于无终态回调时复位） */
    onEnd?: () => void;
}
/**
 * 语音输入适配器：由宿主实现并注入，可薄封装任意流式或非流式 ASR 接口。
 * - 流式：`start` 后多次调用 `handlers.onInterim`，用户停止时 `stop()` 触发 `onFinal`；
 * - 非流式：`start` 后仅采集音频，用户停止时 `stop()` 发起一次性转写并回调 `onFinal`。
 */
interface VoiceInputAdapter {
    /** 启动一次语音输入会话（建立连接/申请麦克风）；可返回 Promise，失败请调用 onError 或抛错 */
    start: (handlers: VoiceInputHandlers) => void | Promise<void>;
    /** 用户点击停止：结束采集并等待最终结果（通过 handlers.onFinal 返回） */
    stop: () => void | Promise<void>;
    /** 放弃本次输入：释放麦克风/连接，不再回调最终结果 */
    cancel: () => void | Promise<void>;
}
/** 语音输入按钮文案（可按需局部覆盖） */
interface VoiceInputLabels {
    start: string;
    stop: string;
    starting: string;
    listening: string;
    recognizing: string;
    cancel: string;
    placeholder: string;
    emptyResult: string;
    error: string;
}
/** RichEditor 语音输入配置（传入即启用右下角语音输入按钮） */
interface VoiceInputConfig {
    /** 语音识别适配器（流式或非流式均由宿主注入） */
    adapter: VoiceInputAdapter;
    /** 单独禁用语音按钮（编辑器整体 disabled 时始终禁用） */
    disabled?: boolean;
    /**
     * 最终文本插入位置：
     * - 'cursor'（默认）：启动时的光标/选区处；编辑器从未聚焦且选区停在文首时自动追加到文末
     * - 'end'：固定追加到文末
     */
    insertAt?: 'cursor' | 'end';
    /** 最终文本插入前的转换（如去掉口头禅、补充标点） */
    transformText?: (text: string) => string;
    /** 单次录音最长秒数，达到后自动触发 stop()；不传不限时 */
    maxDurationSeconds?: number;
    /** 文案覆盖 */
    labels?: Partial<VoiceInputLabels>;
    /** 挂到语音输入层上的自定义 className */
    className?: string;
}
interface VoiceInputButtonProps {
    editor: Editor;
    config: VoiceInputConfig;
    /** 编辑器整体禁用态（来自 RichEditor disabled） */
    disabled?: boolean;
    /** RichEditor 的 dataTestId 前缀，派生子测试 ID（默认 tk-rich-editor） */
    dataTestId?: string;
}
declare function VoiceInputButton({ editor, config, disabled, dataTestId, }: VoiceInputButtonProps): React__default.JSX.Element;

/**
 * RichEditor — 开箱即用的受控 Markdown / HTML 所见即所得富文本编辑器基座
 *
 * 核心规范：
 *   1. 外部默认以标准 Markdown 为单一事实来源（SSOT），亦兼容 HTML；
 *   2. 内部基于 Tiptap 3 提供高保真排版、表格列宽拖拽持久化与文字颜色/高亮；
 *   3. 挂载更新互斥锁与实质差异守卫，杜绝光标跳动与无限重渲染；
 *   4. 支持快捷键拦截（Ctrl+S 保存 / Esc 取消）；
 *   5. immediatelyRender: false 规避 SSR 服务端水合不一致；
 *   6. 零 Tailwind 强绑定，样式完全消费随包 `--tk-*` CSS 变量。
 */

interface RichEditorProps {
    value?: string;
    onChange?: (markdown: string) => void;
    onChangeHtml?: (html: string) => void;
    placeholder?: string;
    disabled?: boolean;
    autoFocus?: boolean;
    showToolbar?: boolean;
    toolbarDataTestId?: string;
    extraToolbarActions?: React__default.ReactNode;
    onSaveShortcut?: () => void;
    onCancelShortcut?: () => void;
    className?: string;
    editorClassName?: string;
    /** 外层容器自定义内联样式（支持直接覆盖 CSS Token，如 --tk-radius-block） */
    style?: React__default.CSSProperties;
    textColors?: ColorOption[];
    highlightColors?: ColorOption[];
    extensions?: any[];
    extensionOptions?: DefaultEditorExtensionsOptions;
    dataTestId?: string;
    multilineToolbar?: boolean;
    /** 按项裁剪顶部工具栏按钮；整组全部裁剪时不渲染该组（含折叠触发器）及多余分割线 */
    hiddenToolbarItems?: EditorToolbarItem[];
    /** 工具栏是否将按类别功能组折叠为单按钮菜单（默认 true 折叠以适配窄屏，false 全量平铺） */
    collapsibleToolbar?: boolean;
    /** 是否启用表格上下文浮动气泡菜单（光标位于表格单元格内时浮出快捷操作），默认 true，传 false 彻底关闭 */
    showTableBubbleMenu?: boolean;
    /** 高度排版模式：'full' 弹性撑满父容器 | 'auto' 随内容高度自适应 | 'fixed' 受 minHeight 约束，默认 'auto' */
    heightMode?: 'full' | 'auto' | 'fixed';
    /** 编辑区最小高度（数值默认转为 px，亦可传 '260px' 等字符串） */
    minHeight?: number | string;
    /** 文件拖拽悬浮态感知（为 true 时外边框呈现高亮环） */
    isDragging?: boolean;
    /** 是否渲染隐藏的 Native textarea 桥接（用于原生表单集成与自动化测试桥接，带 aria-hidden="true" 与 tabIndex={-1}） */
    renderHiddenTextarea?: boolean;
    /** 是否展示底部栏 */
    showFooter?: boolean;
    /** 底部栏提示文本 */
    tipsText?: string;
    /** 自定义底部栏渲染函数 */
    renderFooter?: (editor: Editor) => React__default.ReactNode;
    /**
     * 右下角语音输入按钮配置（按需启用）。
     * 不传则不渲染任何语音相关 DOM；传入后由宿主注入流式/非流式 ASR 适配器，
     * 录音期间实时展示中间文本，结束后把最终文本插入光标处。
     */
    voiceInput?: VoiceInputConfig;
}
declare function RichEditor({ value, onChange, onChangeHtml, placeholder, disabled, autoFocus, showToolbar, toolbarDataTestId, extraToolbarActions, onSaveShortcut, onCancelShortcut, className, editorClassName, style, textColors, highlightColors, extensions, extensionOptions, dataTestId, multilineToolbar, hiddenToolbarItems, collapsibleToolbar, showTableBubbleMenu, heightMode, minHeight, isDragging, renderHiddenTextarea, showFooter, tipsText, renderFooter, voiceInput, }: RichEditorProps): React__default.JSX.Element;

/**
 * TableBubbleMenu — 表格上下文浮动气泡菜单
 *
 * 职责：当光标处于表格单元格内部时自动浮现，提供行/列新增与删除及整表删除操作。
 * 设计边界：
 *   1. 零外部 UI / 图标库依赖，纯原生内联 SVG 图标驱动；
 *   2. 样式完全消费随包 `--tk-*` CSS 变量，支持浅色与暗黑模式；
 *   3. 挂载于 Tiptap BubbleMenu，宿主可通过开关属性自主控制启用/关闭。
 */

interface TableBubbleMenuProps {
    editor: Editor;
    className?: string;
}
declare function TableBubbleMenu({ editor, className }: TableBubbleMenuProps): React__default.JSX.Element | null;

/**
 * ColorPicker — 编辑器纯原生颜色选择器下拉组件
 *
 * 职责：提供轻量、零依赖的文字颜色与高亮画笔选择面板。
 * 纯原生 DOM 事件与 `--tk-*` CSS 变量驱动，自适应浅深色模式。
 */

interface ColorPickerProps {
    editor: Editor;
    type: 'text' | 'highlight';
    trigger: React__default.ReactNode;
    colors?: ColorOption[];
    title?: string;
    disabled?: boolean;
    className?: string;
    dataTestId?: string;
}
declare function ColorPicker({ editor, type, trigger, colors, title, disabled, className, dataTestId, }: ColorPickerProps): React__default.JSX.Element;

/**
 * tiptap/table/handle-click — 列边界手柄的点击识别（内部模块）
 *
 * 交互契约：用户在 column-resize-handle 上按下后几乎不位移地抬起（< 5px 且 < 400ms），
 * 判定为"点击"而非"拖拽"，通过 window 自定义事件通知宿主弹出列宽设置面板；
 * 拖拽行为仍由 prosemirror-tables 的 columnResizing 处理。
 */

declare const TABLE_COLUMN_CLICK_EVENT = "tiptap:table-column-click";
interface TableColumnClickDetail {
    tablePos: number;
    columnIndex: number;
    currentWidth: number | null;
    clientX: number;
    clientY: number;
}
/** 从 column-resize-handle 元素向上找到所属 table 节点位置及列索引。 */
declare function resolveHandleTarget(view: any, handleEl: HTMLElement): TableColumnClickDetail | null;

declare const ResizableTableCell: _tiptap_core.Node<_tiptap_extension_table.TableCellOptions, any>;
declare const ResizableTableHeader: _tiptap_core.Node<_tiptap_extension_table.TableHeaderOptions, any>;
declare const ResizableTable: _tiptap_core.Node<_tiptap_extension_table.TableOptions, any>;

export { type ColorOption, ColorPicker, type ColorPickerProps, DEFAULT_HIGHLIGHT_COLORS, DEFAULT_TEXT_COLORS, type DefaultEditorExtensionsOptions, EditorToolbar, type EditorToolbarItem, type EditorToolbarProps, ResizableTable, ResizableTableCell, ResizableTableHeader, RichEditor, type RichEditorProps, TABLE_COLUMN_CLICK_EVENT, TableBubbleMenu, type TableBubbleMenuProps, type TableColumnClickDetail, type VoiceInputAdapter, VoiceInputButton, type VoiceInputButtonProps, type VoiceInputConfig, type VoiceInputHandlers, type VoiceInputLabels, type VoiceInputState, createDefaultEditorExtensions, resolveHandleTarget };
```
