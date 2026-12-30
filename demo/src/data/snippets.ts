/**
 * 各能力入口的最小参考代码片段（对齐 demo 的 data/snippets）
 *
 * 与 docs 站各 Demo 一一对应，挂在每张演示卡底部的「代码参考」折叠区，
 * 供「核对某一项能力时，打开即看、下方即是参考代码」。
 * 注意：模板字符串内容紧跟反引号、且结尾紧贴闭合反引号，避免首尾出现空行。
 */
/** 包管理器安装命令：Tab 顺序即展示顺序，默认第一项 */
export const PACKAGE_MANAGERS = ['pnpm', 'npm', 'yarn'] as const;

export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

const PKG = '@tilo-ui/content-kit';

/** 同一份包名版本，按包管理器给出等价安装命令（StartSection 的 InstallTabs 消费） */
export const INSTALL_SNIPPETS: Record<PackageManager, string> = {
  pnpm: `pnpm add ${PKG}`,
  npm: `npm install ${PKG}`,
  yarn: `yarn add ${PKG}`,
};

export const SNIPPETS = {
  start: `import { useState, useEffect } from 'react';
import { StreamingMarkdown } from '@tilo-ui/content-kit/markdown';
import '@tilo-ui/content-kit/styles.css';

function AgentReply({ body }: { body: ReadableStream<Uint8Array> }) {
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(true);
  useEffect(() => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let acc = '';
    (async () => {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          setStreaming(false);
          break;
        }
        acc += decoder.decode(value, { stream: true });
        setText(acc);
      }
    })();
    return () => reader.cancel();
  }, [body]);
  return <StreamingMarkdown content={text} hasNextChunk={streaming} />;
}`,

  stream: `import { StreamingMarkdown, defaultUrlTransform } from '@tilo-ui/content-kit/markdown';

<StreamingMarkdown
  content={accumulated}
  hasNextChunk={busy}
  smooth={{ drainMs: 150, maxCharIntervalMs: 6 }}
  urlTransform={(url) => (url.startsWith('cite://') ? url : defaultUrlTransform(url))}
/>`,
  markdown: `import { MarkdownContent } from '@tilo-ui/content-kit/markdown';
import '@tilo-ui/content-kit/styles.css';

<MarkdownContent content={source} />`,
  mermaid: `import { MarkdownContent, defaultMarkdownComponents } from '@tilo-ui/content-kit/markdown';
import { MermaidDiagram } from '@tilo-ui/content-kit/mermaid';

const components = {
  ...defaultMarkdownComponents,
  code: ({ className, children, ...props }) =>
    className?.includes('language-mermaid') ? (
      <MermaidDiagram
        code={String(children ?? '').replace(/\\n$/, '')}
        hasNextChunk={streaming}
      />
    ) : (
      <code className={className} {...props}>{children}</code>
    ),
};

<MarkdownContent content={source} components={components} />`,
  convert: `import {
  ensureHtml,
  htmlToMarkdown,
  projectDocxHtmlToMarkdown,
} from '@tilo-ui/content-kit/convert';

const html = ensureHtml(markdown);
const md = htmlToMarkdown(html); // 修复 colspan 合并表头与嵌套表拍平
const projected = projectDocxHtmlToMarkdown(docxHtml); // 提取复杂表与样式对齐`,
  docxConvert: `import { projectDocxHtmlToMarkdown } from '@tilo-ui/content-kit/convert';
import { DocxMarkdownProjection } from '@tilo-ui/content-kit/markdown';

// 1) 结构化提取 Word HTML（保留居中/右对齐、普通表转 GFM、复杂表提取元数据）
const { markdown, tables } = projectDocxHtmlToMarkdown(docxHtml);

// 2) 直接渲染可阅读的 Markdown + 富表格对照视图（零 WASM）
<DocxMarkdownProjection html={docxHtml} />`,
  content: `import {
  sanitizeHtml,
  isMarkdown,
  isHtml,
  calculateTableColumnWidths,
  injectTableWidthsToHtml,
} from '@tilo-ui/content-kit/content';

const clean = sanitizeHtml(dirty);          // 白名单剥离 script / iframe / 事件属性
const widths = calculateTableColumnWidths(rows);
const html = injectTableWidthsToHtml(tableHtml);`,
  legal: `import {
  normalizeLegalMarkdown,
  stripLeadingDocumentTitle,
  boldLegalSectionHeadings,
} from '@tilo-ui/content-kit/legal';

const next = normalizeLegalMarkdown(source);`,
  theme: `import { applyProfile, profileFromDocumentTemplate } from '@tilo-ui/content-kit/theme';

const profile = profileFromDocumentTemplate(settings);
const { style, applied, rejected } = applyProfile(profile);`,
  editor: `import {
  RichEditor,
  type VoiceInputAdapter,
  type VoiceInputHandlers,
} from '@tilo-ui/content-kit/tiptap';

// 开箱即用的受控编辑器：工具栏默认按类别折叠，可按项裁剪并接入语音输入
<RichEditor
  value={markdown}
  onChange={setMarkdown}
  placeholder="在此输入或编辑内容..."
  collapsibleToolbar             // 默认 true 折叠菜单；传 false 恢复全量平铺按钮
  hiddenToolbarItems={['strike']} // 按按钮 data-testid 后缀裁剪
  showTableBubbleMenu={true}      // 表格浮动上下文菜单开关（默认 true）
  heightMode="auto"               // 高度模式：'auto' | 'full' | 'fixed'
  voiceInput={{ adapter: voiceAdapter }} // start(handlers) / stop() / cancel()
/>

// VoiceInputAdapter：流式多次 onInterim；非流式在 stop() 后一次性 onFinal
const voiceAdapter: VoiceInputAdapter = {
  start: (handlers: VoiceInputHandlers) => connectAsr(handlers),
  stop: () => stopAsr(),
  cancel: () => cancelAsr(),
};`,
  docx: `import { DocxComparePreview, DocxPreview } from '@tilo-ui/content-kit/docx';

// 本地 Worker 模式：宿主提供 docxodus@17.x 静态资源路径（SDK 零 docxodus import）
<DocxPreview
  data={arrayBuffer}
  workerUrl="/docxodus/17.4.0/docxodus.worker.js"
  wasmBasePath="/docxodus/17.4.0/wasm/"
  defaultPaginated={false}
  onResolveRevisions={(ids, action) => submitResolve(ids, action)}
/>

// 双文档修订对比：单次 compareDocuments 缓存字节，归并修改/新增/删除卡片
<DocxComparePreview
  originalData={v1Bytes}
  modifiedData={v2Bytes}
  workerUrl="/docxodus/17.4.0/docxodus.worker.js"
  wasmBasePath="/docxodus/17.4.0/wasm/"
  onExportCompareDocx={(bytes) => saveAsDocx(bytes)}
/>`,
  docxReport: `import { useRef } from 'react';
import { DocxPreview, type DocxPreviewHandle } from '@tilo-ui/content-kit/docx';
import {
  createReviewTagComponents,
  DocxMarkdownProjection,
  MarkdownContent,
  REVIEW_CUSTOM_TAGS,
} from '@tilo-ui/content-kit/markdown';

const ref = useRef<DocxPreviewHandle | null>(null);
const tags = createReviewTagComponents({
  onJumpAnchor: (needle, anchorId) =>
    anchorId ? ref.current?.scrollToAnchor(anchorId, needle) : ref.current?.scrollToText(needle),
});

<DocxPreview
  ref={ref}
  html={serverHtml}
  renderMarkdownView={(html) => <DocxMarkdownProjection html={html} />}
/>
<MarkdownContent
  content={reportMarkdown}
  customTags={[...REVIEW_CUSTOM_TAGS]}
  customTagComponents={tags}
  paragraphTag="div"
/>`,
  collab: `import { computeMembers, tiloAwarenessAdapter } from '@tilo-ui/content-kit/collab';

// 连接与鉴权由宿主注入；本演示使用内存 Mock provider。
const view = computeMembers(provider, tiloAwarenessAdapter);`,
} as const;

export const SNIPPETS_EN = {
  docx: `import { DocxComparePreview, DocxPreview } from '@tilo-ui/content-kit/docx';

// Local Worker mode: host supplies docxodus@17.x static asset paths (zero docxodus import in SDK)
<DocxPreview
  data={arrayBuffer}
  workerUrl="/docxodus/17.4.0/docxodus.worker.js"
  wasmBasePath="/docxodus/17.4.0/wasm/"
  locale="en"
  defaultPaginated={false}
  onResolveRevisions={(ids, action) => submitResolve(ids, action)}
/>

// Two-document redline comparison: caches comparedBytes once, merges adjacent Modified/Inserted/Deleted cards
<DocxComparePreview
  originalData={v1Bytes}
  modifiedData={v2Bytes}
  workerUrl="/docxodus/17.4.0/docxodus.worker.js"
  wasmBasePath="/docxodus/17.4.0/wasm/"
  locale="en"
  onExportCompareDocx={(bytes) => saveAsDocx(bytes)}
/>`,
  docxReport: `import { useRef } from 'react';
import { DocxPreview, type DocxPreviewHandle } from '@tilo-ui/content-kit/docx';
import {
  createReviewTagComponents,
  DocxMarkdownProjection,
  MarkdownContent,
  REVIEW_CUSTOM_TAGS,
} from '@tilo-ui/content-kit/markdown';

const ref = useRef<DocxPreviewHandle | null>(null);
const tags = createReviewTagComponents({
  jumpTitlePrefix: 'Locate in document',
  onJumpAnchor: (needle, anchorId) =>
    anchorId ? ref.current?.scrollToAnchor(anchorId, needle) : ref.current?.scrollToText(needle),
});

<DocxPreview
  ref={ref}
  html={serverHtml}
  locale="en"
  renderMarkdownView={(html) => <DocxMarkdownProjection html={html} emptyText="No content to display" />}
/>
<MarkdownContent
  content={reportMarkdown}
  customTags={[...REVIEW_CUSTOM_TAGS]}
  customTagComponents={tags}
  paragraphTag="div"
/>`,
  convert: `import {
  ensureHtml,
  htmlToMarkdown,
  projectDocxHtmlToMarkdown,
} from '@tilo-ui/content-kit/convert';

const html = ensureHtml(markdown);
const md = htmlToMarkdown(html); // Expands colspan headers & excludes nested tables
const projected = projectDocxHtmlToMarkdown(docxHtml); // Extracts rich tables & style alignments`,
  docxConvert: `import { projectDocxHtmlToMarkdown } from '@tilo-ui/content-kit/convert';
import { DocxMarkdownProjection } from '@tilo-ui/content-kit/markdown';

// 1) Extract structured Markdown + rich table metadata from Word HTML
const { markdown, tables } = projectDocxHtmlToMarkdown(docxHtml);

// 2) Render the readable Markdown + rich tables view (zero WASM)
<DocxMarkdownProjection html={docxHtml} emptyText="No content to display" />`,
} as const;
