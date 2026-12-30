# @tilo-ui/content-kit

简体中文 | [English](./README.en.md)

> 为 AI Agent 前端而生的内容渲染与编辑 SDK —— 把 SSE 流式 Markdown 渲染、HTML⇄Markdown 转换、Tiptap 表格、Yjs 协同与法律文书规则，做成可复用的开源积木。

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![types](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](#)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../issues)
[![docs](https://img.shields.io/badge/docs-在线文档与Demo-d4a017.svg)](https://tilo-ui.github.io/content-kit/)

📖 **在线文档与交互式 Demo**：<https://tilo-ui.github.io/content-kit/>（含 SSE 流式渲染实时演示，文档站本身即由本 SDK 渲染）

🔗 **源码双端托管**：[GitHub](https://github.com/tilo-ui/content-kit) · [CNB](https://cnb.cool/tilo-work/tilo-content-kit) —— 同一份提交，GitHub 侧为镜像与 Pages 部署源，CNB 侧为主开发仓（Issue / PR 均可提）。

一套**按需引入、零捆绑**的前端内容能力库：你只取自己要的那一块，其余不会进包。它脱胎于真实的法律文书生产系统，**核心面向 AI Agent 相关前端**——尤其擅长对接后端 SSE 流式输出，边收边渲染，把 token 流实时变成可用内容。核心层与具体产品解耦，也可独立用于任何需要富内容渲染 / 编辑的场景。

## 为什么在 AI Agent 时代需要它

- **输出形态从“聊天气泡”升级为“可交付文档”**：Agent 生成的不再是几行问答，而是长篇方案、合同、带合并单元格的复杂表格、Mermaid 架构图与 Word 修订稿；普通聊天渲染器在中途截断的表格、复杂 Word 样式与双向回写上会频繁崩坏。
- **打通人机协作完整闭环**：从后端 SSE 流式输出（`StreamingMarkdown`）、结构化审阅与双文档修订对比（`/docx` + 审阅标签联动）、人机协同编辑与撤销隔离（`/tiptap` + `/collab`），到 HTML ⇄ Markdown 双向回写（`/convert` + `/content`），覆盖 Agent 内容从生成、审阅、编辑到入库的全链路。
- **把重复造的脆弱胶水沉淀为可靠基础设施**：流式未闭合语法补全与零闪烁切换、白名单 HTML / URL 安全过滤、后端可下发但防注入的 `--tk-*` 主题契约、前后端一致的表格列宽分配——每个 AI 应用都会踩一遍的坑，一次性解决并由自动化测试护航。
- **按需组合、零捆绑、零业务绑定**：9 个独立子入口与可选 `peerDependencies`，只用流式渲染就只引 `/markdown`，只做 Word 审阅就只引 `/docx`，不把编辑器、协同或特定行业规则强行塞进主包。

## ✨ 特性

- 🧩 **多入口、按需引入**：`/content` `/convert` `/legal` `/markdown` `/mermaid` `/docx` `/tiptap` `/collab` `/theme`，各入口彼此独立。
- 🌊 **SSE 流式 Markdown 渲染**：为 AI Agent 后端的 SSE 输出而生，静态与增量（流式）渲染同源，边收边渲染，零闪烁。
- 🔁 **HTML ⇄ Markdown 双向转换**：`marked` + `turndown` 只在真正需要时引入。
- 🧰 **开箱即用的富文本编辑器**：`RichEditor` + `EditorToolbar` 内置格式工具栏（默认按类别折叠为菜单，可 `hiddenToolbarItems` 按项裁剪）、表格气泡菜单、`ResizableTable` 列宽持久化与 Markdown 双向回写。
- 🎙 **编辑器语音输入**：`RichEditor` 右下角按需启用，宿主注入流式/非流式 ASR 适配器，实时展示中间文本并写入编辑器。
- 📐 **Tiptap 表格扩展**：可持久化列宽 + 工具，不止于默认表格。
- 🤝 **Yjs 协同基座**：隔离撤销栈、awareness；连接与鉴权由宿主注入。
- 🎨 **主题 token 契约**：后端下发变量 → 校验 → 内联为 `--tk-*` CSS 变量，宿主一键换肤。
- ⚖️ **中国法律文书规则**：文书标题去重、大写数字章节标题等（零依赖纯函数层）。
- 🟦 **TypeScript 优先**：ESM / CJS / 类型声明齐备。

## 📦 安装

```bash
pnpm add @tilo-ui/content-kit@<version>
```

> 包发布在公开 registry（CNB 公有源）：`https://npm.cnb.cool/tilo-work/tilo-npm-content-kit/-/packages/`，安装即用，无需私有凭据。源码公开托管于 GitHub，欢迎 fork 与贡献。

React / Tiptap / Yjs / mermaid 等由宿主提供（`peerDependencies`），SDK 不打包它们——同一应用内需保证单一版本实例。`mermaid` 仅在使用 `/mermaid` 子入口时需要安装。

## 🚀 快速开始

```ts
import * as content from '@tilo-ui/content-kit/content';
import { themeStyle } from '@tilo-ui/content-kit/theme';
import '@tilo-ui/content-kit/styles.css';

// 形态判定 / 清洗 / 表格列宽算法（零 React，可 SSR）
content.isMarkdown(text);

// 动态主题：后端变量 -> --tk-* 内联变量
const { style } = themeStyle(profile.tokens);
```

各入口职责一览：

| 入口 | 负责 |
| --- | --- |
| `/content` | 形态判定、HTML 清洗、表格列宽算法（零 React） |
| `/convert` | HTML ⇄ Markdown 转换（`htmlToMarkdown` 支持 `colspan` 合并表头与嵌套表隔离，`projectDocxHtmlToMarkdown` 提取复杂表与样式对齐） |
| `/legal` | 中国法律文书域规则（零依赖） |
| `/markdown` | 统一 Markdown 渲染（静态 / 流式同源）、`DocxMarkdownProjection` 富表格投影及审阅报告标签 Preset（`REVIEW_CUSTOM_TAGS` / `createReviewTagComponents`） |
| `/mermaid` | Mermaid 图表渲染（独立子入口，运行时动态加载 mermaid） |
| `/docx` | Word（`.docx`）审阅预览、修订面板、`DocxComparePreview` 双文档修订对比与受控直渲（零可选 peer 静态耦合，由宿主注入 `workerUrl` / `wasmBasePath`） |
| `/tiptap` | 富文本编辑器基座（`RichEditor` / `EditorToolbar` / `ResizableTable` / `VoiceInputButton`）与可持久化列宽表格扩展 |
| `/collab` | Yjs 协同装配（撤销隔离、awareness） |
| `/theme` | 主题 token 契约（`themeStyle()`） |
| `styles.css` | 随包样式，全部消费 `--tk-*`，宿主可覆盖 |

> `/editor` 是 `/tiptap` 的过渡别名（已标记 `@deprecated`，1.0 移除），新代码请用 `/tiptap`。

## 🌊 SSE 流式对接

本 SDK 的核心场景是 **AI Agent 前端**：后端通过 SSE / 流式接口持续推送增量 token，前端用 `StreamingMarkdown` 边收边渲染，无需等整段生成完。

```tsx
import { useState, useEffect } from 'react';
import { StreamingMarkdown } from '@tilo-ui/content-kit/markdown';

// 对接 AI Agent 后端的流式响应，把增量片段累积进 state，流式渲染
function AgentReply({ body }: { body: ReadableStream<Uint8Array> }) {
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(true);
  useEffect(() => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    (async () => {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          setStreaming(false);
          break;
        }
        buf += decoder.decode(value, { stream: true });
        setText(buf);
      }
    })();
    return () => reader.cancel();
  }, [body]);
  return <StreamingMarkdown content={text} hasNextChunk={streaming} />;
}
```

- `StreamingMarkdown` 与静态的 `MarkdownContent` **同源渲染**：共用同一套 remark 插件与主题样式，不会因流式 / 静态切换而样式或行为漂移。
- `hasNextChunk` 控制「还有后续分片」：`true` 时自动补全尾部未闭合的粗体 / 代码 / 表格分隔行等并显示光标，`false` 时回到静态终态；`incompleteMarkdown="placeholder"` 可把未闭合片段交给骨架组件。
- `smooth` 可启用自适应平滑打字机队列（默认 `false`；传 `true` 或 `{ drainMs, maxCharIntervalMs }`），大块文本到达时按时间窗提速排空并保护 UTF-16 代理对；初始挂载即为静态终态（`hasNextChunk={false}`）时不触发回放。
- `urlTransform` 透传自定义 URL 校验逻辑（可配合重导出的 `defaultUrlTransform` 放行 `cite://` 等自定义协议，其余危险协议仍按默认安全规则过滤）。
- 白名单自定义标签用 `customTags` + `customTagComponents`（如 `<think>`），非白名单标签保持纯文本；`disableDefaultStyles` 可按 `table / ul / ol / pre / blockquote` 关闭默认样式。
- 业务专属逻辑（引用锚点、法律归一化预处理）由宿主在二者之上叠加，SDK 不内嵌产品规则。

## 🧰 富文本编辑器

`/tiptap`（`/editor` 为兼容别名）导出开箱即用的 `RichEditor` 与 `EditorToolbar`：受控 `value` / `onChange` 双向同步 Markdown，内置文字颜色、高亮、标题、对齐、列表、引用、表格与撤销/重做。

- **工具栏按类别折叠**：`EditorToolbar` 默认 `collapsible: true`，文字样式、标题、对齐、列表与引用各折叠为单个菜单按钮，窄屏不再挤压正文；传 `collapsibleToolbar={false}`（或 `EditorToolbar` 的 `collapsible={false}`）恢复全量平铺按钮。
- **按项裁剪**：`hiddenToolbarItems`（`EditorToolbar` 为 `hiddenItems`）接收按钮键名（如 `'strike'`、`'code'`、`'table'`），被裁剪按钮不渲染；组内裁空时自动收起该组与多余分割线。
- **响应式与附件能力**：`multilineToolbar` 在单行平滑横滚与多行语义组折行之间切换；`extraToolbarActions` 常驻业务插槽；`showTableBubbleMenu` 控制表格浮动菜单；`ResizableTable` 拖拽列宽写回 `colwidth`。

```tsx
import { RichEditor } from '@tilo-ui/content-kit/tiptap';

<RichEditor
  value={markdown}
  onChange={setMarkdown}
  collapsibleToolbar
  hiddenToolbarItems={['strike', 'code']}
  placeholder="在此输入或编辑内容..."
/>;
```

## 🎙 编辑器语音输入

`RichEditor` 内置可选的右下角语音输入按钮（`voiceInput`，按需启用）：SDK 负责按钮交互、状态机、内容浮层与结果插入，麦克风采集与识别协议由宿主通过 `VoiceInputAdapter` 注入，**流式与非流式接口共用同一份契约**。`/tiptap` 与 `/editor` 同步导出 `VoiceInputButton` 及相关类型。

```tsx
import { useMemo, useRef } from 'react';
import { RichEditor, type VoiceInputAdapter, type VoiceInputHandlers } from '@tilo-ui/content-kit/tiptap';

function VoiceEditor({ value, onChange }: { value: string; onChange: (md: string) => void }) {
  const handlersRef = useRef<VoiceInputHandlers | null>(null);

  const adapter = useMemo<VoiceInputAdapter>(() => ({
    start: (handlers) => {
      handlersRef.current = handlers;
      // 流式：在连接回调里持续调用 handlers.onInterim(累计文本)
      // 非流式：无需 onInterim，停止后一次性 onFinal(最终文本)
      return startYourAsrSession({
        onInterim: (text) => handlers.onInterim(text),
        onFinal: (text) => handlers.onFinal(text),
        onError: (err) => handlers.onError(err),
      });
    },
    stop: () => stopYourAsrSession(),
    cancel: () => cancelYourAsrSession(),
  }), []);

  return <RichEditor value={value} onChange={onChange} voiceInput={{ adapter }} />;
}
```

- **流式接口**：`start` 后多次 `handlers.onInterim(累计文本)` 实时刷新浮层内容，停止后由 `handlers.onFinal(最终文本)` 写入编辑器；**非流式接口**：用户停止时 `stop()` 发起一次性转写，完成后 `onFinal` 即可。
- `voiceInput` 可选配置：`insertAt: 'cursor' | 'end'`（默认光标/选区处；从未聚焦时自动追加到文末）、`transformText`（插入前清洗）、`maxDurationSeconds`（最长录音时长，到时自动停止）、`labels`（文案覆盖）、`disabled`（单独禁用按钮）。
- 交互与状态：点击右下角按钮开始/停止录音，浮层实时展示状态、计时与中间文本，右上角可取消；错误或空结果会提示并自动复位，不污染原正文。

## 🧜 Mermaid 图表

`/mermaid` 是独立子入口，不进入 `/markdown` 的默认模块图。宿主需自行安装 `mermaid@11`（optional peer），并在 `/markdown` 的 `code` 渲染器里显式替换为 `MermaidDiagram`：

```bash
pnpm add @tilo-ui/content-kit mermaid
```

```tsx
import { MarkdownContent, defaultMarkdownComponents } from '@tilo-ui/content-kit/markdown';
import { MermaidDiagram } from '@tilo-ui/content-kit/mermaid';

const components = {
  ...defaultMarkdownComponents,
  code: ({ className, children, ...props }) =>
    className?.includes('language-mermaid') ? (
      <MermaidDiagram
        code={String(children ?? '').replace(/\n$/, '')}
        hasNextChunk={streaming} // 围栏未闭合时只显示源码，不解析、不渲染
        theme="auto"             // 从容器 --tk-* token 推导；也支持 light / dark / 自定义 variables
      />
    ) : (
      <code className={className} {...props}>{children}</code>
    ),
};

<MarkdownContent content={source} components={components} />
```

- `mermaid` 运行时在客户端动态 `import('mermaid')`；SSR 只输出源码占位，主包与 `/markdown` 模块图不含 mermaid。
- 渲染失败、空 SVG、超时或未安装依赖时回退为可复制的源码；默认文案不暴露内部堆栈，`onError` 可上报，`errorFallback` 可替换为自定义重试 UI。
- 同一实例的新请求会忽略旧结果；组件卸载清理 Mermaid 临时 DOM。主题通过 `theme: 'base'` + `themeVariables` 注入，跟随容器 `--tk-*` 与 `data-theme` / `class` 切换。
- 本期不做 SVG/PNG 导出；`debounceMs` 默认 0，只在代码块闭合后渲染一次。

## 🤝 参与开发

我们非常欢迎社区贡献 —— 一行文档、一个示例、一块新能力都算数。

```bash
# GitHub 镜像 / CNB 主仓任选其一
git clone https://github.com/tilo-ui/content-kit.git
cd content-kit
# 或 CNB 主仓
git clone https://cnb.cool/tilo-work/tilo-content-kit.git
cd tilo-content-kit
pnpm install
pnpm build
pnpm test
pnpm typecheck
```

- 本地预览：`pnpm dev`
- 目录约定：`docs/` 只放说明文档；文档 / Demo 站源码在 `demo/`（Pages 产物 `demo/dist`）。
- 公共 API 入口以 `package.json` 的 `exports` 为准；构建和 `api/*.api.md` 快照覆盖共用入口解析，`pnpm api:check` 同时校验 API 漂移、缺失/过期快照。新增入口自动进入构建和快照门禁；有意变更先 `pnpm api:update` 并复核 `git diff api/`。
- 想认领任务？关注仓库 issue（标记 `good first issue` 的更适合起步），或来讨论设计。
- 提交前请阅读 `CONTRIBUTING.md` 与行为准则，保持 PR 小而聚焦。
- 自动发布：推送 `v*` Tag（如 `v0.6.11`，须与 `package.json` 版本一致且 `CHANGELOG.md` 存在对应版本段落）时，GitHub Actions 执行 `build / typecheck / test / api:check` 门禁并发布到 GitHub Packages（`https://npm.pkg.github.com`）；也支持在 Actions 页面手动触发。首次发布前需保证 GitHub 仓库所属账号/组织与包 scope 一致（如组织 `tilo-ui`），并在 Packages 设置中配置包可见性（公开包需设为 Public）。

## 🗺️ 范围

本库聚焦**内容渲染与编辑的共享能力**。部分能力带域约束：样式按 Tilo 设计 token 体系、法律文书规则仅对中文公文成立、协同产品态通过可注入适配器解耦。复用前请确认与你的系统兼容。完整设计见仓库 `src/` 注释与 `api/` 快照。

## 🧱 核心第三方库

仅 `marked` 与 `turndown` 为运行时依赖；其余均为可选 `peerDependencies`，由宿主按需提供、SDK 不打包。

| 库 | 依赖类型 | 对应入口 / 用途 | Git 主页 |
| --- | --- | --- | --- |
| **marked** | 运行依赖 | `/convert`：Markdown → HTML 解析 | <https://github.com/markedjs/marked> |
| **turndown** | 运行依赖 | `/convert`：HTML → Markdown 转换 | <https://github.com/mixmark-io/turndown> |
| **React** (`react` / `react-dom`) | 可选 peer | 组件渲染基座 | <https://github.com/facebook/react> |
| **react-markdown** | 可选 peer | `/markdown`：静态与流式同源渲染 | <https://github.com/remarkjs/react-markdown> |
| **remark-gfm** | 可选 peer | `/markdown`：GFM 表格与扩展语法 | <https://github.com/remarkjs/remark-gfm> |
| **Tiptap** (`@tiptap/*`) | 可选 peer | `/tiptap` `/collab`：富文本编辑器与协同扩展 | <https://github.com/ueberdosis/tiptap> |
| **ProseMirror** (`prosemirror-model` / `state` / `tables`) | 可选 peer | `/tiptap`：底层文档模型与表格列宽 | [prosemirror](https://github.com/ProseMirror/prosemirror) · [prosemirror-tables](https://github.com/ProseMirror/prosemirror-tables) |
| **Yjs / y-websocket** | 可选 peer | `/collab`：CRDT 协同与在线态 | [yjs](https://github.com/yjs/yjs) · [y-websocket](https://github.com/yjs/y-websocket) |
| **Mermaid** | 可选 peer | `/mermaid`：动态按需图表渲染 | <https://github.com/mermaid-js/mermaid> |
| **Docxodus** | 可选 peer（宿主注入 Worker/WASM） | `/docx`：Word 审阅与修订对比 | <https://github.com/JSv4/Docxodus> |

## 📄 License

[MIT](./LICENSE)
