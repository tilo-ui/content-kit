# API 快照：@tilo-ui/content-kit/docx

> 自动生成，请勿手改。刷新：`pnpm api:update`。校验：`pnpm api:check`。

<!-- 类型摘要 sha256:cdd0c91656eb3550 -->

## 运行时导出符号

- `CONTENT_KIT_VERSION`
- `DOCX_COMMENT_RENDER_MODE`
- `DOCX_PAGINATION_MODE`
- `DOCX_REVISION_PRESENTATION`
- `DocxComparePreview`
- `DocxPreview`
- `RevisionPanel`
- `compareDocxToBytes`
- `compareDocxToHtml`
- `default`
- `getDocxDocumentMetadata`
- `getDocxSemanticChanges`
- `invalidateDocxEngine`
- `mergeRevisionsToChanges`
- `paginateDocxDocument`
- `rescalePaginatedPages`
- `stripAnchorPrefix`

## 类型声明（归一化，含本地共享 chunk）

```ts
import * as React$1 from 'react';
export { C as CONTENT_KIT_VERSION } from './version.js';

/**
 * /docx 子入口契约与协议常量（零外部运行时依赖）
 *
 * 字段命名严格对齐 Docxodus Worker 协议（RevisionListEntry / CommentListEntry /
 * ConversionOptions / SemanticChangeSet），避免宿主与 SDK 间产生重复转换层或引入重型 devDependency。
 */
declare const DOCX_COMMENT_RENDER_MODE: {
    readonly Disabled: -1;
    readonly EndnoteStyle: 0;
    readonly Inline: 1;
    readonly Margin: 2;
};
declare const DOCX_PAGINATION_MODE: {
    readonly None: 0;
    readonly Paginated: 1;
};
declare const DOCX_REVISION_PRESENTATION: {
    readonly Docxodus: 0;
    readonly Word: 1;
};
type DocxCommentRenderMode = (typeof DOCX_COMMENT_RENDER_MODE)[keyof typeof DOCX_COMMENT_RENDER_MODE];
type DocxPaginationMode = (typeof DOCX_PAGINATION_MODE)[keyof typeof DOCX_PAGINATION_MODE];
type DocxRevisionPresentation = (typeof DOCX_REVISION_PRESENTATION)[keyof typeof DOCX_REVISION_PRESENTATION];
interface DocxConversionOptions {
    pageTitle?: string;
    commentRenderMode?: DocxCommentRenderMode;
    paginationMode?: DocxPaginationMode;
    renderFootnotesAndEndnotes?: boolean;
    renderHeadersAndFooters?: boolean;
    renderTrackedChanges?: boolean;
    showFormattingChanges?: boolean;
    showInsertionsAndDeletions?: boolean;
    showDeletedContent?: boolean;
    renderMoveOperations?: boolean;
    revisionPresentation?: DocxRevisionPresentation;
    documentLanguage?: string;
    stampAnchors?: boolean;
}
interface DocxCompareOptions {
    authorName?: string;
    caseInsensitive?: boolean;
    renderTrackedChanges?: boolean;
}
type DocxLocale = 'zh' | 'en';
type DocxRevisionType = 'insert' | 'delete' | 'move' | 'format' | 'structure';
type DocxRevisionAction = 'accept' | 'reject';
type DocxViewMode = 'word' | 'markdown';
interface DocxRevisionEntry {
    id: string;
    type: DocxRevisionType;
    family: string;
    author: string;
    date?: string;
    text: string;
    partUri?: string;
    scope?: string;
    anchorId?: string;
    resolutionStatus?: string;
}
interface DocxCommentEntry {
    anchorId: string;
    id: number;
    author: string;
    initials?: string;
    date?: string;
    text: string;
    parentAnchorId?: string;
    resolved?: boolean;
}
interface DocxReviewStats {
    revisionsCount: number;
    commentsCount: number;
    hasReviewMarks: boolean;
}
type DocxCompareChangeType = 'replace' | 'insert' | 'delete';
interface DocxCompareChangeItem {
    changeId: string;
    changeType: DocxCompareChangeType;
    beforeText: string;
    afterText: string;
    revisionIds: string[];
    anchorId?: string;
    author: string;
    date?: string;
}
type DocxSemanticChangeOperation = 'insert' | 'delete' | 'move' | 'modify';
type DocxSemanticValue = {
    kind: 'absent';
} | {
    kind: 'string';
    value: string;
} | {
    kind: 'integer';
    value: number | string;
} | {
    kind: 'boolean';
    value: boolean;
} | {
    kind: 'number';
    value: number;
} | {
    kind: 'digest';
    algorithm: string;
    profile: string;
    value: string;
} | {
    kind: 'object';
    value: Record<string, DocxSemanticValue>;
} | {
    kind: 'array';
    value: DocxSemanticValue[];
} | {
    kind: string;
    [key: string]: unknown;
};
interface DocxSemanticChange {
    id: string;
    operation: DocxSemanticChangeOperation;
    family: string;
    partUri: string;
    path: string;
    leftAnchor: string | null;
    rightAnchor: string | null;
    leftScope: string | null;
    rightScope: string | null;
    moveId: string | null;
    before: DocxSemanticValue;
    after: DocxSemanticValue;
}
interface DocxSemanticChangeSet {
    schema: 'docxodus.semantic-changes';
    schemaVersion: 1;
    changeCount: number;
    changes: DocxSemanticChange[];
}
interface DocxSectionMetadata {
    sectionIndex: number;
    pageWidthPt?: number;
    pageHeightPt?: number;
    marginTopPt?: number;
    marginRightPt?: number;
    marginBottomPt?: number;
    marginLeftPt?: number;
    contentWidthPt?: number;
    contentHeightPt?: number;
    headerPt?: number;
    footerPt?: number;
    paragraphCount?: number;
    tableCount?: number;
    hasHeader?: boolean;
    hasFooter?: boolean;
}
interface DocxDocumentMetadata {
    sections?: DocxSectionMetadata[];
    totalParagraphs?: number;
    totalTables?: number;
    hasFootnotes?: boolean;
    hasEndnotes?: boolean;
    hasTrackedChanges?: boolean;
    hasComments?: boolean;
    [key: string]: unknown;
}
interface DocxCompareResult {
    comparedBytes: Uint8Array;
    html: string;
    revisions: DocxRevisionEntry[];
    changes: DocxCompareChangeItem[];
}
interface DocxPreviewHandle {
    scrollToText: (needle: string) => boolean;
    scrollToComment: (commentId: number) => boolean;
    scrollToAnchor: (anchorId: string, fallbackText?: string) => boolean;
    scrollToRevision: (revision: string | Pick<DocxRevisionEntry, 'id' | 'anchorId' | 'text'>) => boolean;
    scrollToPage: (pageNumber: number) => boolean;
}
interface DocxPreviewProps {
    data?: ArrayBuffer | Uint8Array | null;
    workerUrl?: string;
    wasmBasePath?: string;
    html?: string;
    revisions?: DocxRevisionEntry[];
    comments?: DocxCommentEntry[];
    fileName?: string;
    /** 是否渲染顶部工具栏（默认 true；为 false 时整条工具栏不渲染） */
    showToolbar?: boolean;
    /** 是否显示修订与批注数量徽章（默认 false） */
    showReviewStats?: boolean;
    /** 是否显示页码指示器与上一页/下一页翻页按钮（默认 true） */
    showPageNavigation?: boolean;
    /** 是否显示「分页视图 / 连续阅读」切换按钮（默认 true） */
    showPaginationToggle?: boolean;
    /** 是否显示「Word 原貌 / 纯文本视图」切换按钮（默认 true） */
    showViewModeToggle?: boolean;
    /** 是否显示「切换定稿视图 / 显示修订痕迹」按钮（默认 true） */
    showRevisionToggle?: boolean;
    /** 是否显示「隐藏批注 / 显示批注」按钮（默认 true） */
    showCommentToggle?: boolean;
    /** 是否显示窄容器下的「批注与修订」抽屉开关按钮（默认 true） */
    showSidePanelToggle?: boolean;
    showRevisions?: boolean;
    onShowRevisionsChange?: (show: boolean) => void;
    showComments?: boolean;
    paginated?: boolean;
    /** 是否默认以分页视图渲染（默认 false，保持纯净流式阅读） */
    defaultPaginated?: boolean;
    onPaginatedChange?: (paginated: boolean) => void;
    viewMode?: DocxViewMode;
    defaultViewMode?: DocxViewMode;
    onViewModeChange?: (mode: DocxViewMode) => void;
    renderMarkdownView?: (html: string) => React.ReactNode;
    onResolveRevisions?: (revisionIds: string[], action: DocxRevisionAction) => void;
    onPaginateDocument?: (doc: Document, container: HTMLElement, staging: HTMLElement) => number | void;
    loadingText?: string;
    locale?: DocxLocale;
    onNumPagesChange?: (numPages: number | null) => void;
    onStatsChange?: (stats: DocxReviewStats) => void;
    onRenderError?: (error: Error) => void;
    className?: string;
    testId?: string;
}
interface DocxComparePreviewProps {
    originalData?: ArrayBuffer | Uint8Array | null;
    modifiedData?: ArrayBuffer | Uint8Array | null;
    workerUrl?: string;
    wasmBasePath?: string;
    authorName?: string;
    caseInsensitive?: boolean;
    html?: string;
    revisions?: DocxRevisionEntry[];
    changes?: DocxCompareChangeItem[];
    fileName?: string;
    showRevisions?: boolean;
    onShowRevisionsChange?: (show: boolean) => void;
    paginated?: boolean;
    defaultPaginated?: boolean;
    onPaginatedChange?: (paginated: boolean) => void;
    loadingText?: string;
    emptyText?: string;
    noDiffText?: string;
    locale?: DocxLocale;
    onCompareComplete?: (result: DocxCompareResult) => void;
    onCompareError?: (error: Error) => void;
    onResolveChange?: (item: DocxCompareChangeItem, action: DocxRevisionAction) => void;
    onExportCompareDocx?: (comparedBytes: Uint8Array) => void;
    onPaginateDocument?: (doc: Document, container: HTMLElement, staging: HTMLElement) => number | void;
    className?: string;
    testId?: string;
}

/**
 * DocxPreview — 支持原生修订、批注、分页切换与受控直渲的响应式 Word 预览组件
 *
 * 特点：
 * - 零可选 peer 依赖：Markdown 投影通过 `renderMarkdownView` 插槽注入；
 * - 支持本地二进制渲染（单例后台引擎）与受控 `html` 直渲双模式；
 * - 切换修订/定稿或分页复用同一实例，显隐批注不重建 iframe；
 * - 宽容器（>= 760px）右侧栏与窄容器抽屉均支持批注/修订切换与锚点双向定位。
 */

declare const DocxPreview: React$1.ForwardRefExoticComponent<DocxPreviewProps & React$1.RefAttributes<DocxPreviewHandle>>;

/**
 * DocxComparePreview — 双文档修订对比预览与变更归并卡片组件
 *
 * 设计要点：
 * - 本地模式先调用 1 次 `compareDocuments` 产出并缓存 `comparedBytes`，
 *   后续渲染、切换定稿/分页与导出修订对比稿全部复用同一份字节，不重复执行对比；
 * - 渲染走 `convertDocxToHtml`（保留原生锚点、Word 修订样式与中文配置）；
 * - 变更卡片默认由 `getRevisions(comparedBytes)` 经 `mergeRevisionsToChanges` 邻接归并；
 * - 支持受控模式直渲服务端预渲染 `html` 与 `changes`/`revisions`（不创建 Worker）。
 */

declare function DocxComparePreview({ originalData, modifiedData, workerUrl, wasmBasePath, authorName: authorNameProp, caseInsensitive, html: controlledHtml, revisions: controlledRevisions, changes: controlledChanges, fileName: fileNameProp, showRevisions: controlledShowRevisions, onShowRevisionsChange, paginated: controlledPaginated, defaultPaginated, onPaginatedChange, loadingText: loadingTextProp, emptyText: emptyTextProp, noDiffText: noDiffTextProp, locale, onCompareComplete, onCompareError, onResolveChange, onExportCompareDocx, onPaginateDocument, className, testId, }: DocxComparePreviewProps): React$1.JSX.Element;

/**
 * RevisionPanel — 修订列表、审阅人筛选与可选操作回调面板（宽屏侧栏 / 窄屏抽屉 / 嵌入式 Tab 共用）
 */

interface RevisionPanelProps {
    variant: 'sidebar' | 'drawer';
    revisions: DocxRevisionEntry[];
    activeRevisionId: string | null;
    onSelectRevision: (revision: DocxRevisionEntry) => void;
    onResolveRevisions?: (revisionIds: string[], action: DocxRevisionAction) => void;
    embedded?: boolean;
    locale?: DocxLocale;
}
declare function RevisionPanel({ variant, revisions, activeRevisionId, onSelectRevision, onResolveRevisions, embedded, locale, }: RevisionPanelProps): React$1.JSX.Element;

/**
 * compareUtils — 锚点前缀剥离与修订记录邻接归并纯函数
 */

/** 剥离 `p:body:<unid>` 等锚点前缀，返回最后一段标识符。 */
declare function stripAnchorPrefix(anchorId: string): string;
/**
 * 将原始修订记录列表按同 `anchorId` + 同 `author` 邻接归并为「修改 / 新增 / 删除」变更项。
 */
declare function mergeRevisionsToChanges(revisions: readonly DocxRevisionEntry[], options?: {
    defaultAuthor?: string;
}): DocxCompareChangeItem[];

/**
 * pagination — 零外部依赖的客户端 Word 版面分页排版引擎
 *
 * 背景：
 * - `docxodus` 在 `paginationMode: 1` 下仅输出隐藏的 `#pagination-staging`
 *   （含 `[data-section-index]` 分节几何尺寸与 `#pagination-hf-registry` 页眉页脚）
 *   以及空的 `#pagination-container`，不含内联 `<script>`；
 * - 本引擎在 iframe 文档内将内容排版为独立纸张盒 `.page-box`，支持：
 *   1. 多节横竖混排（如竖排 A4 正文 + 横排 A4 附表）；
 *   2. 首页 / 默认 / 偶数页页眉页脚挂载与兜底页码；
 *   3. 显式分页符（`.page-break` / `[data-page-break]` / `break-before: page`）；
 *   4. 超长表格按行跨页拆分并复制表头；
 *   5. 按容器宽度自适应等比缩放且外层 `.tk-docx-page-slot` 精确贴合缩放后尺寸；
 *   6. 重复调用幂等（不丢内容、不生成重复页）。
 */

interface DocxPageInfo {
    pageNumber: number;
    sectionIndex: number;
    widthPt: number;
    heightPt: number;
    orientation: 'portrait' | 'landscape';
    element: HTMLElement;
}
interface DocxPaginationResult {
    totalPages: number;
    pages: DocxPageInfo[];
}
interface DocxPaginationOptions {
    viewportWidthPx?: number;
    locale?: DocxLocale;
}
/** 按宿主可用宽度重算每张纸张盒的等比缩放因子与外层槽尺寸。 */
declare function rescalePaginatedPages(doc: Document, viewportWidthPx?: number): void;
/**
 * 将 iframe 内的 Word HTML 排版为真实分页纸张盒 `.page-box`。
 * 幂等可重复调用：先清空旧页再从源容器重新排版。
 */
declare function paginateDocxDocument(doc: Document, options?: DocxPaginationOptions): DocxPaginationResult;

/**
 * engine — 单例后台渲染引擎客户端（纯协议通信，零 docxodus import）
 *
 * 设计要点：
 * 1. 按 `${workerUrl}::${wasmBasePath}` 复用单一 Worker 实例，切换文档无需重载运行环境；
 * 2. 严格处理 `{ type: "ready" }` 握手后再下发 `init`，任一阶段超时或异常均清理实例以便重试；
 * 3. 所有发送字节经 `cloneDocxBytes` 拷贝副本并以 Transferable 移交，避免宿主共享缓存 buffer 被 detach。
 */

/** 对比两份 `.docx` 字节并返回包含修订标记的新 `.docx` 字节。 */
declare function compareDocxToBytes(originalData: ArrayBuffer | Uint8Array, modifiedData: ArrayBuffer | Uint8Array, workerUrl: string, wasmBasePath: string, options?: DocxCompareOptions, signal?: AbortSignal): Promise<Uint8Array>;
/** 轻量修订对比工具：直接对比两份 `.docx` 并返回 HTML（不带锚点/中文定制选项）。 */
declare function compareDocxToHtml(originalData: ArrayBuffer | Uint8Array, modifiedData: ArrayBuffer | Uint8Array, workerUrl: string, wasmBasePath: string, options?: DocxCompareOptions, signal?: AbortSignal): Promise<string>;
/** 读取两份 `.docx` 的底层结构化 IR 变更集合（原始协议 `leftBytes` / `rightBytes`）。 */
declare function getDocxSemanticChanges(leftData: ArrayBuffer | Uint8Array, rightData: ArrayBuffer | Uint8Array, workerUrl: string, wasmBasePath: string, settings?: Record<string, unknown>, signal?: AbortSignal): Promise<DocxSemanticChangeSet>;
/** 读取 `.docx` 文档分节、页宽与段落/表格概览元数据。 */
declare function getDocxDocumentMetadata(data: ArrayBuffer | Uint8Array, workerUrl: string, wasmBasePath: string, signal?: AbortSignal): Promise<DocxDocumentMetadata>;
/** 失效并立即同步终止指定 `(workerUrl, wasmBasePath)` 对应的单个渲染实例，不影响其它实例。 */
declare function invalidateDocxEngine(workerUrl: string, wasmBasePath: string): void;

export { DOCX_COMMENT_RENDER_MODE, DOCX_PAGINATION_MODE, DOCX_REVISION_PRESENTATION, type DocxCommentEntry, type DocxCommentRenderMode, type DocxCompareChangeItem, type DocxCompareChangeType, type DocxCompareOptions, DocxComparePreview, type DocxComparePreviewProps, type DocxCompareResult, type DocxConversionOptions, type DocxDocumentMetadata, type DocxLocale, type DocxPageInfo, type DocxPaginationMode, type DocxPaginationOptions, type DocxPaginationResult, DocxPreview, type DocxPreviewHandle, type DocxPreviewProps, type DocxReviewStats, type DocxRevisionAction, type DocxRevisionEntry, type DocxRevisionPresentation, type DocxRevisionType, type DocxSectionMetadata, type DocxSemanticChange, type DocxSemanticChangeOperation, type DocxSemanticChangeSet, type DocxSemanticValue, type DocxViewMode, RevisionPanel, type RevisionPanelProps, compareDocxToBytes, compareDocxToHtml, DocxPreview as default, getDocxDocumentMetadata, getDocxSemanticChanges, invalidateDocxEngine, mergeRevisionsToChanges, paginateDocxDocument, rescalePaginatedPages, stripAnchorPrefix };
```
