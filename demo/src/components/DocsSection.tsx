/**
 * DocsSection — 使用文档（完整 README）
 *
 * 独立成页后直接展开完整 README：入口职责表、安装、SSE 对接、参与开发与
 * 范围边界。内容仍由 SDK 自身的 MarkdownContent 渲染（dogfooding），
 * 代码块带复制按钮。
 */
import { MarkdownContent } from '@tilo-ui/content-kit/markdown';
import { Accordion } from './Accordion';
import { docsMarkdownComponents } from './docsMarkdown';
// Vite ?raw：以纯文本形式内联仓库根 README，交由 SDK 渲染
import readmeRaw from '../../../README.md?raw';

export function DocsSection() {
  return (
    <div className="docs-page-card">
      <Accordion
        id="ref-readme"
        title="完整 README"
        summary="入口职责表、安装、SSE 对接、参与开发与范围边界（由 SDK 渲染仓库 README）"
        defaultOpen
      >
        <article className="docs-panel">
          <MarkdownContent content={readmeRaw} components={docsMarkdownComponents} />
        </article>
      </Accordion>
    </div>
  );
}

export default DocsSection;