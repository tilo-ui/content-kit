/**
 * i18n — /docx 子入口轻量双语文案字典（零外部依赖，默认中文保持向后兼容）
 */

import type { DocxCompareChangeType, DocxLocale, DocxRevisionType } from './types';

export interface DocxMessages {
  defaultFileName: string;
  loadingPreview: string;
  missingPreviewConfig: string;
  renderFailed: string;
  retry: string;
  emptyPreview: string;
  revisionsStat: (n: number) => string;
  commentsStat: (n: number) => string;
  pageIndicator: (cur: number, total: number) => string;
  prevPage: string;
  nextPage: string;
  viewWord: string;
  viewMarkdown: string;
  continuousView: string;
  paginatedView: string;
  hideRevisions: string;
  showRevisions: string;
  hideComments: string;
  showComments: string;
  commentsTab: (n: number) => string;
  revisionsTab: (n: number) => string;
  collapseComments: string;
  collapseRevisions: string;
  commentsAndRevisions: string;
  commentsListBtn: string;
  revisionsListBtn: string;

  commentsSidebarTitle: (n: number) => string;
  commentsDrawerTitle: (n: number) => string;
  defaultReviewer: string;
  resolvedBadge: string;

  revisionsSidebarTitle: (n: number) => string;
  revisionsDrawerTitle: (n: number) => string;
  allReviewers: string;
  reviewerOption: (author: string, count: number) => string;
  selectAll: string;
  acceptSelected: string;
  rejectSelected: string;
  noMatchingRevisions: string;
  formatOrStructureFallback: string;
  revisionTypes: Record<DocxRevisionType, string>;

  defaultCompareAuthor: string;
  defaultCompareFileName: string;
  loadingCompare: string;
  compareEmpty: string;
  compareNoDiff: string;
  missingCompareConfig: string;
  compareFailed: string;
  compareTitle: (n: number) => string;
  nonTextRevisionsPill: (n: number) => string;
  nonTextRevisionsNotice: (n: number) => string;
  changesPill: (n: number) => string;
  replacePill: (n: number) => string;
  insertPill: (n: number) => string;
  deletePill: (n: number) => string;
  collapseChanges: string;
  changesListBtn: (n: number) => string;
  exportCompareDocx: string;
  accept: string;
  reject: string;
  changeTypes: Record<DocxCompareChangeType, string>;

  pageFooter: (cur: number, total: number) => string;
}

export const DOCX_MESSAGES: Record<DocxLocale, DocxMessages> = {
  zh: {
    defaultFileName: 'Word 文档',
    loadingPreview: '正在加载文档预览…',
    missingPreviewConfig: '文档预览配置缺失，请重试或下载原文件查看',
    renderFailed: '文档渲染失败，请重试或下载原文件查看',
    retry: '重试',
    emptyPreview: '暂无可预览的文档内容',
    revisionsStat: (n) => `修订 ${n}`,
    commentsStat: (n) => `批注 ${n}`,
    pageIndicator: (cur, total) => `第 ${cur} / ${total} 页`,
    prevPage: '上一页',
    nextPage: '下一页',
    viewWord: 'Word 原貌',
    viewMarkdown: '纯文本视图',
    continuousView: '连续阅读',
    paginatedView: '分页视图',
    hideRevisions: '切换定稿视图',
    showRevisions: '显示修订痕迹',
    hideComments: '隐藏批注',
    showComments: '显示批注',
    commentsTab: (n) => `批注（${n}）`,
    revisionsTab: (n) => `修订（${n}）`,
    collapseComments: '收起批注',
    collapseRevisions: '收起修订',
    commentsAndRevisions: '批注与修订',
    commentsListBtn: '批注列表',
    revisionsListBtn: '修订列表',

    commentsSidebarTitle: (n) => `批注（${n}）`,
    commentsDrawerTitle: (n) => `批注列表（${n}）`,
    defaultReviewer: '审阅人',
    resolvedBadge: '已解决',

    revisionsSidebarTitle: (n) => `修订（${n}）`,
    revisionsDrawerTitle: (n) => `修订列表（${n}）`,
    allReviewers: '全部审阅人',
    reviewerOption: (author, count) => `${author}（${count}）`,
    selectAll: '全选',
    acceptSelected: '接受所选',
    rejectSelected: '拒绝所选',
    noMatchingRevisions: '无匹配修订记录',
    formatOrStructureFallback: '（格式或结构变更）',
    revisionTypes: {
      insert: '新增',
      delete: '删除',
      move: '移动',
      format: '格式',
      structure: '结构',
    },

    defaultCompareAuthor: '修订对比',
    defaultCompareFileName: '修订对比稿',
    loadingCompare: '正在对比文档修订差异…',
    compareEmpty: '请提供原稿与修改稿以开始修订对比',
    compareNoDiff: '两份文档内容一致，未检测到修订差异',
    missingCompareConfig: '文档对比配置缺失，请重试',
    compareFailed: '文档对比失败，请重试',
    compareTitle: (n) => `修订对比（${n}）`,
    nonTextRevisionsPill: (n) => `格式/结构修订 ${n}`,
    nonTextRevisionsNotice: (n) => `检测到 ${n} 处格式或结构修订（无正文增删）`,
    changesPill: (n) => `变更 ${n}`,
    replacePill: (n) => `修改 ${n}`,
    insertPill: (n) => `新增 ${n}`,
    deletePill: (n) => `删除 ${n}`,
    collapseChanges: '收起变更',
    changesListBtn: (n) => `变更列表（${n}）`,
    exportCompareDocx: '导出修订对比稿',
    accept: '接受',
    reject: '拒绝',
    changeTypes: {
      replace: '修改',
      insert: '新增',
      delete: '删除',
    },

    pageFooter: (cur, total) => `第 ${cur} / ${total} 页`,
  },
  en: {
    defaultFileName: 'Word Document',
    loadingPreview: 'Loading document preview…',
    missingPreviewConfig: 'Document preview configuration is missing. Please retry or download the file.',
    renderFailed: 'Failed to render document. Please retry or download the file.',
    retry: 'Retry',
    emptyPreview: 'No document content to preview',
    revisionsStat: (n) => `Revisions ${n}`,
    commentsStat: (n) => `Comments ${n}`,
    pageIndicator: (cur, total) => `Page ${cur} / ${total}`,
    prevPage: 'Prev',
    nextPage: 'Next',
    viewWord: 'Word View',
    viewMarkdown: 'Plain Text',
    continuousView: 'Continuous',
    paginatedView: 'Paginated',
    hideRevisions: 'Final View',
    showRevisions: 'Show Revisions',
    hideComments: 'Hide Comments',
    showComments: 'Show Comments',
    commentsTab: (n) => `Comments (${n})`,
    revisionsTab: (n) => `Revisions (${n})`,
    collapseComments: 'Hide Comments',
    collapseRevisions: 'Hide Revisions',
    commentsAndRevisions: 'Comments & Revisions',
    commentsListBtn: 'Comments',
    revisionsListBtn: 'Revisions',

    commentsSidebarTitle: (n) => `Comments (${n})`,
    commentsDrawerTitle: (n) => `Comments (${n})`,
    defaultReviewer: 'Reviewer',
    resolvedBadge: 'Resolved',

    revisionsSidebarTitle: (n) => `Revisions (${n})`,
    revisionsDrawerTitle: (n) => `Revisions (${n})`,
    allReviewers: 'All reviewers',
    reviewerOption: (author, count) => `${author} (${count})`,
    selectAll: 'Select all',
    acceptSelected: 'Accept selected',
    rejectSelected: 'Reject selected',
    noMatchingRevisions: 'No matching revisions',
    formatOrStructureFallback: '(Formatting or structural change)',
    revisionTypes: {
      insert: 'Insert',
      delete: 'Delete',
      move: 'Move',
      format: 'Format',
      structure: 'Structure',
    },

    defaultCompareAuthor: 'Comparison',
    defaultCompareFileName: 'Comparison Document',
    loadingCompare: 'Comparing document revisions…',
    compareEmpty: 'Provide original and modified documents to start comparison',
    compareNoDiff: 'Both documents are identical; no revisions detected',
    missingCompareConfig: 'Document comparison configuration is missing. Please retry.',
    compareFailed: 'Document comparison failed. Please retry.',
    compareTitle: (n) => `Revision Comparison (${n})`,
    nonTextRevisionsPill: (n) => `Format/Structure ${n}`,
    nonTextRevisionsNotice: (n) => `Detected ${n} formatting or structural revision(s) (no text changes)`,
    changesPill: (n) => `Changes ${n}`,
    replacePill: (n) => `Modified ${n}`,
    insertPill: (n) => `Inserted ${n}`,
    deletePill: (n) => `Deleted ${n}`,
    collapseChanges: 'Hide changes',
    changesListBtn: (n) => `Changes (${n})`,
    exportCompareDocx: 'Export Redline .docx',
    accept: 'Accept',
    reject: 'Reject',
    changeTypes: {
      replace: 'Modified',
      insert: 'Inserted',
      delete: 'Deleted',
    },

    pageFooter: (cur, total) => `Page ${cur} / ${total}`,
  },
};

export function getDocxMessages(locale: DocxLocale = 'zh'): DocxMessages {
  return locale === 'en' ? DOCX_MESSAGES.en : DOCX_MESSAGES.zh;
}
