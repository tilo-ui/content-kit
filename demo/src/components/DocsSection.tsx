/**
 * DocsSection — 使用文档（中英双语 README，支持点击文内链接直接切换）
 */
import { MarkdownContent } from '@tilo-ui/content-kit/markdown';
import { useLocale } from '../i18n';
import { Accordion } from './Accordion';
import { docsMarkdownComponents } from './docsMarkdown';
import readmeZh from '../../../README.md?raw';
import readmeEn from '../../../README.en.md?raw';

export function DocsSection() {
  const isEn = useLocale() === 'en';
  const content = isEn ? readmeEn : readmeZh;

  return (
    <div className="docs-page-card">
      <Accordion
        id="ref-readme"
        title={isEn ? 'Full README (English)' : '完整 README'}
        summary={
          isEn
            ? 'Entry responsibilities, installation, SSE integration, Word review, and contributing (rendered by the SDK).'
            : '入口职责表、安装、SSE 对接、参与开发与范围边界（由 SDK 渲染仓库 README）'
        }
        defaultOpen
      >
        <article className="docs-panel">
          <MarkdownContent content={content} components={docsMarkdownComponents} />
        </article>
      </Accordion>
    </div>
  );
}

export default DocsSection;
