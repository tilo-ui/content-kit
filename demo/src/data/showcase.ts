/**
 * showcase — 综合演示的「一份会介绍自己的文档」（中英双语）
 */
import type { DemoLocale } from '../i18n';

export const SHOWCASE_SAMPLE = `<think confidence="0.91" effort="0.8s">
这份文档不是静态页面，而是由 @tilo-ui/content-kit 自己渲染的。
你看到的标题、表格、代码块、提示卡和引用，都会随着 token 到达逐段出现；
左侧是流式前缀，右侧是同一份 Markdown 的静态终稿。
</think>

# 一份会自己写自己的文档

**@tilo-ui/content-kit** 把 AI 输出从 token 流变成可编辑文档。下面这张表既是目录，也是九个入口的职责边界。

<note tone="info" title="你正在看的就是 Demo">
左侧是当前流式前缀，右侧是同一份 Markdown 的静态终稿；两侧共用插件、预处理与主题。滚动到这里会自动开演，也可以暂停、重播、切换暗色。工具栏里的「骨架占位」「关闭默认样式」分别对应 incompleteMarkdown 与 disableDefaultStyles；左栏底部的渲染次数与耗时来自 debug.onMetrics。
</note>

| 入口 | 职责 | 最小 API |
| :-- | --- | --- |
| /markdown | 流式与静态 Markdown | StreamingMarkdown / MarkdownContent |
| /docx | Word 审阅与修订对比 | DocxPreview / DocxComparePreview |
| /mermaid | Mermaid 图表渲染 | MermaidDiagram |
| /convert | Markdown ⇄ HTML | ensureHtml / htmlToMarkdown |
| /content | 形态判定与清洗 | sanitizeHtml / isMarkdown |
| /legal | 中文公文归一化 | normalizeLegalMarkdown |
| /tiptap | 富文本编辑器与工具栏 | RichEditor / EditorToolbar / VoiceInputButton |
| /collab | Yjs 协同与撤销隔离 | createIsolatedUndoManagers |
| /theme | 主题 token 校验 | themeStyle |

## 流式渲染：先补全，再排版

半截链接、未闭合粗体、正在输入中的表格，都不应该让页面抖一下。渲染前的 scanner 会补全尾部语法；也可以切到骨架占位，用三点动画替代半截片段。

同时支持两项对话常用能力：[smooth 自适应排空](cite://smooth-drain)在突发大块 token 到达时自动提速并在时间窗内平稳输出，[urlTransform 协议透传](cite://url-transform)允许宿主安全放行自定义链接协议（点击上方高亮引用可体验），其余协议仍走默认安全过滤。

\`\`\`tsx
import { StreamingMarkdown, defaultUrlTransform } from '@tilo-ui/content-kit/markdown';

<StreamingMarkdown
  content={accumulated}
  hasNextChunk={busy}
  smooth={{ drainMs: 150, maxCharIntervalMs: 6 }}
  urlTransform={(url) => (url.startsWith('cite://') ? url : defaultUrlTransform(url))}
  incompleteMarkdown="complete"
  customTags={['think', 'note', 'cite', 'table-playground']}
  debug={{ onMetrics: console.table }}
/>
\`\`\`

> 未闭合链接只保留标签文本，不暴露半截 URL；等 hasNextChunk 变 false 且平滑队列排空后才是最终态。<cite index="1" source="CHANGELOG">行为变更</cite>

## 编辑器：折叠工具栏与语音输入

RichEditor 自带完整格式工具栏：文字样式、标题层级、对齐方式、列表与引用按类别折叠为单个菜单按钮，窄屏不再挤压正文；传 collapsibleToolbar={false} 可恢复全量平铺，hiddenToolbarItems 可按按钮裁剪，组内按钮裁空时自动收起该组与多余分割线。

右下角语音输入按需启用：不传 voiceInput 时不渲染任何语音 DOM；传入宿主注入的 VoiceInputAdapter 后，同一套契约同时覆盖流式（多次 onInterim 实时出字）与非流式（stop 后一次性 onFinal）ASR 接口。

\`\`\`tsx
import { RichEditor, type VoiceInputAdapter } from '@tilo-ui/content-kit/tiptap';

const voiceAdapter: VoiceInputAdapter = {
  start: (handlers) => connectAsr(handlers), // onInterim / onFinal / onError
  stop: () => stopAsr(),
  cancel: () => cancelAsr(),
};

<RichEditor
  value={markdown}
  onChange={setMarkdown}
  collapsibleToolbar
  hiddenToolbarItems={['strike', 'code']}
  voiceInput={{ adapter: voiceAdapter }}
/>
\`\`\`

> 识别期间浮层实时展示状态、计时与中间文本，支持取消、错误提示与 maxDurationSeconds 最长时长保护；停止后最终文本插入启动时的光标位置，多行结果按段落单事务插入。下方「富文本编辑器」演示用 Mock 适配器模拟流式与非流式两种接口。

## 表格调整与单元格合并

下面这张表可以直接改：拖动列边把手调整列宽；拖选相邻单元格会高亮，可直接合并，跨行或跨列单元格也可以拆回。表格数据是演示用的费用明细。

<table-playground></table-playground>

## 其余入口，按需引入

- **转换**：ensureHtml 把 Markdown 转成可粘贴的 HTML，htmlToMarkdown 反向回读；
- **清洗**：sanitizeHtml 只保留白名单标签，脚本、iframe 与 on* 事件全部剥离；
- **法律**：normalizeLegalMarkdown 把「一、」「（一）」收成统一层级，不做法律业务可整块跳过；
- **编辑器**：RichEditor 内置工具栏（默认按类别折叠，可 hiddenToolbarItems 裁剪）、表格气泡菜单、列宽拖拽与 Markdown 回写，右下角支持按需启用语音输入；
- **协同**：createIsolatedUndoManagers 把人机撤销分开，AI 改写可独立回退；
- **主题**：themeStyle 先校验 token 再注入 CSS 变量，换肤不重建样式表。

<note tone="warning" title="边界">
这里只有合成 SSE 与内存 Mock，没有真实模型网关、协同房间或鉴权；能力介绍与代码片段都来自当前仓库。
</note>

完整 API 见 [使用文档](#/docs)。需要最小接入，直接看[开发接入](#/start)。`;

export const SHOWCASE_SAMPLE_EN = `<think confidence="0.91" effort="0.8s">
This document is not a static page — it is rendered live by @tilo-ui/content-kit itself.
Headings, tables, code blocks, callouts, and citations appear incrementally as tokens arrive.
The left pane shows the live streaming prefix; the right pane renders the exact same final Markdown.
</think>

# A document that renders itself

**@tilo-ui/content-kit** turns AI token streams into structured, editable documents. The table below doubles as a map of all nine public entry points.

<note tone="info" title="You are looking at the live demo">
Left is the streaming prefix, right is the final static render sharing the same plugins, preprocessing, and theme scope. Use the toolbar to toggle Skeleton Placeholder, Disable Default Styles, and Dark Theme while observing live metrics from debug.onMetrics.
</note>

| Entry | Responsibility | Key API |
| :-- | --- | --- |
| /markdown | Streaming & static Markdown | StreamingMarkdown / MarkdownContent |
| /docx | Word review & redline compare | DocxPreview / DocxComparePreview |
| /mermaid | Mermaid diagrams | MermaidDiagram |
| /convert | Markdown ⇄ HTML | ensureHtml / htmlToMarkdown |
| /content | Detection & sanitization | sanitizeHtml / isMarkdown |
| /legal | Chinese legal normalization | normalizeLegalMarkdown |
| /tiptap | Rich text editor & toolbar | RichEditor / EditorToolbar / VoiceInputButton |
| /collab | Yjs collaboration & undo isolation | createIsolatedUndoManagers |
| /theme | Theme token validation | themeStyle |

## Streaming: complete syntax before layout

Half-typed links, unclosed bold markers, and mid-stream tables should never cause layout jitter. Try [adaptive smooth drain](cite://smooth-drain) for burst smoothing, and [urlTransform passthrough](cite://url-transform) to allow custom schemes safely (click either highlighted link).

\`\`\`tsx
import { StreamingMarkdown, defaultUrlTransform } from '@tilo-ui/content-kit/markdown';

<StreamingMarkdown
  content={accumulated}
  hasNextChunk={busy}
  smooth={{ drainMs: 150, maxCharIntervalMs: 6 }}
  urlTransform={(url) => (url.startsWith('cite://') ? url : defaultUrlTransform(url))}
  incompleteMarkdown="complete"
  customTags={['think', 'note', 'cite', 'table-playground']}
  debug={{ onMetrics: console.table }}
/>
\`\`\`

> Unclosed links keep only their label text so raw partial URLs never leak while streaming.<cite index="1" source="CHANGELOG">Behavior note</cite>

## Rich editor: collapsible toolbar & voice input

RichEditor ships with a complete toolbar that collapses formatting groups into menus on narrow screens, supports per-item trimming via hiddenToolbarItems, and offers opt-in voice input with a unified streaming / non-streaming VoiceInputAdapter contract.

<table-playground></table-playground>

## Other entries, imported on demand

- **Convert**: ensureHtml turns Markdown into editor-ready HTML; htmlToMarkdown converts back cleanly;
- **Sanitize**: sanitizeHtml strips scripts, iframes, and inline event handlers via allow-list;
- **Legal**: normalizeLegalMarkdown structures Chinese legal headings (skip freely for non-legal apps);
- **Collab**: createIsolatedUndoManagers separates human and AI undo stacks;
- **Theme**: themeStyle validates tokens before injecting CSS custom properties.

<note tone="warning" title="Demo limits">
This page uses locally synthesized tokens and in-memory mocks — no external LLM endpoint, collaboration room, or auth service is called.
</note>

See the full README in [Docs](#/docs/en) or minimal setup in [Get Started](#/start/en).`;

export function getShowcaseSample(locale: DemoLocale = 'zh'): string {
  return locale === 'en' ? SHOWCASE_SAMPLE_EN : SHOWCASE_SAMPLE;
}

/** 主演示启用的自定义标签白名单 */
export const SHOWCASE_CUSTOM_TAGS = ['think', 'note', 'cite', 'table-playground'] as const;
