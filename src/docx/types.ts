/**
 * /docx 子入口契约与协议常量（零外部运行时依赖）
 *
 * 字段命名严格对齐 Docxodus Worker 协议（RevisionListEntry / CommentListEntry /
 * ConversionOptions / SemanticChangeSet），避免宿主与 SDK 间产生重复转换层或引入重型 devDependency。
 */

export const DOCX_COMMENT_RENDER_MODE = {
  Disabled: -1,
  EndnoteStyle: 0,
  Inline: 1,
  Margin: 2,
} as const;

export const DOCX_PAGINATION_MODE = {
  None: 0,
  Paginated: 1,
} as const;

export const DOCX_REVISION_PRESENTATION = {
  Docxodus: 0,
  Word: 1,
} as const;

export type DocxCommentRenderMode =
  (typeof DOCX_COMMENT_RENDER_MODE)[keyof typeof DOCX_COMMENT_RENDER_MODE];

export type DocxPaginationMode =
  (typeof DOCX_PAGINATION_MODE)[keyof typeof DOCX_PAGINATION_MODE];

export type DocxRevisionPresentation =
  (typeof DOCX_REVISION_PRESENTATION)[keyof typeof DOCX_REVISION_PRESENTATION];

export interface DocxConversionOptions {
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

export interface DocxCompareOptions {
  authorName?: string;
  caseInsensitive?: boolean;
  renderTrackedChanges?: boolean;
}

export type DocxLocale = 'zh' | 'en';

export type DocxRevisionType = 'insert' | 'delete' | 'move' | 'format' | 'structure';

export type DocxRevisionAction = 'accept' | 'reject';

export type DocxViewMode = 'word' | 'markdown';

export interface DocxRevisionEntry {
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

export interface DocxCommentEntry {
  anchorId: string;
  id: number;
  author: string;
  initials?: string;
  date?: string;
  text: string;
  parentAnchorId?: string;
  resolved?: boolean;
}

export interface DocxReviewStats {
  revisionsCount: number;
  commentsCount: number;
  hasReviewMarks: boolean;
}

export type DocxCompareChangeType = 'replace' | 'insert' | 'delete';

export interface DocxCompareChangeItem {
  changeId: string;
  changeType: DocxCompareChangeType;
  beforeText: string;
  afterText: string;
  revisionIds: string[];
  anchorId?: string;
  author: string;
  date?: string;
}

export type DocxSemanticChangeOperation = 'insert' | 'delete' | 'move' | 'modify';

export type DocxSemanticValue =
  | { kind: 'absent' }
  | { kind: 'string'; value: string }
  | { kind: 'integer'; value: number | string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'number'; value: number }
  | { kind: 'digest'; algorithm: string; profile: string; value: string }
  | { kind: 'object'; value: Record<string, DocxSemanticValue> }
  | { kind: 'array'; value: DocxSemanticValue[] }
  | { kind: string; [key: string]: unknown };

export interface DocxSemanticChange {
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

export interface DocxSemanticChangeSet {
  schema: 'docxodus.semantic-changes';
  schemaVersion: 1;
  changeCount: number;
  changes: DocxSemanticChange[];
}

export interface DocxSectionMetadata {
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

export interface DocxDocumentMetadata {
  sections?: DocxSectionMetadata[];
  totalParagraphs?: number;
  totalTables?: number;
  hasFootnotes?: boolean;
  hasEndnotes?: boolean;
  hasTrackedChanges?: boolean;
  hasComments?: boolean;
  [key: string]: unknown;
}

export interface DocxCompareResult {
  comparedBytes: Uint8Array;
  html: string;
  revisions: DocxRevisionEntry[];
  changes: DocxCompareChangeItem[];
}

export interface DocxPreviewHandle {
  scrollToText: (needle: string) => boolean;
  scrollToComment: (commentId: number) => boolean;
  scrollToAnchor: (anchorId: string, fallbackText?: string) => boolean;
  scrollToRevision: (
    revision: string | Pick<DocxRevisionEntry, 'id' | 'anchorId' | 'text'>,
  ) => boolean;
  scrollToPage: (pageNumber: number) => boolean;
}

export interface DocxPreviewProps {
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
  onPaginateDocument?: (
    doc: Document,
    container: HTMLElement,
    staging: HTMLElement,
  ) => number | void;
  loadingText?: string;
  locale?: DocxLocale;
  onNumPagesChange?: (numPages: number | null) => void;
  onStatsChange?: (stats: DocxReviewStats) => void;
  onRenderError?: (error: Error) => void;
  className?: string;
  testId?: string;
}

export interface DocxComparePreviewProps {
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
  onPaginateDocument?: (
    doc: Document,
    container: HTMLElement,
    staging: HTMLElement,
  ) => number | void;
  className?: string;
  testId?: string;
}
