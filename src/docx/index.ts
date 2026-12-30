/**
 * /docx 子入口
 *
 * 提供基于 Web Worker 后台渲染引擎的 Word (.docx) 审阅预览与修订对比组件。
 * 本模块不直接 import 任何重型 WASM 包或可选 peer 依赖，由宿主提供 workerUrl 与 wasmBasePath。
 */

export { DocxPreview, default } from './DocxPreview';
export { DocxComparePreview } from './DocxComparePreview';
export { RevisionPanel, type RevisionPanelProps } from './RevisionPanel';
export { mergeRevisionsToChanges, stripAnchorPrefix } from './compareUtils';
export {
  paginateDocxDocument,
  rescalePaginatedPages,
  type DocxPageInfo,
  type DocxPaginationOptions,
  type DocxPaginationResult,
} from './pagination';
export {
  compareDocxToBytes,
  compareDocxToHtml,
  getDocxDocumentMetadata,
  getDocxSemanticChanges,
  invalidateDocxEngine,
} from './engine';
export { CONTENT_KIT_VERSION } from '../version';
export {
  DOCX_COMMENT_RENDER_MODE,
  DOCX_PAGINATION_MODE,
  DOCX_REVISION_PRESENTATION,
} from './types';
export type {
  DocxCommentEntry,
  DocxCommentRenderMode,
  DocxCompareChangeItem,
  DocxCompareChangeType,
  DocxCompareOptions,
  DocxComparePreviewProps,
  DocxCompareResult,
  DocxConversionOptions,
  DocxDocumentMetadata,
  DocxLocale,
  DocxPaginationMode,
  DocxPreviewHandle,
  DocxPreviewProps,
  DocxReviewStats,
  DocxRevisionAction,
  DocxRevisionEntry,
  DocxRevisionPresentation,
  DocxRevisionType,
  DocxSectionMetadata,
  DocxSemanticChange,
  DocxSemanticChangeOperation,
  DocxSemanticChangeSet,
  DocxSemanticValue,
  DocxViewMode,
} from './types';
