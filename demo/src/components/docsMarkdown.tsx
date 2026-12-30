/**
 * docsMarkdown — README 文档面板的 Markdown 元素覆盖（带复制按钮 + 相对链接站内路由化）
 *
 * - `./README.en.md` / `./README.md` 在站内切换 `#/docs/en` 与 `#/docs`，避免跳回 SPA 首页；
 * - 其余相对路径（`./LICENSE`、`./CHANGELOG.en.md` 等）重写为 GitHub 源码链接新窗口打开。
 */
import type { Components } from 'react-markdown';
import { defaultMarkdownComponents } from '@tilo-ui/content-kit/markdown';
import { GITHUB } from '../data/repos';
import { CopyButton } from './CodeSample';

/** 取代码块的纯文本：子节点通常是单个字符串，防御性兼容数组与节点 */
function codeText(children: unknown): string {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(codeText).join('');
  return '';
}

export const docsMarkdownComponents: Components = {
  ...defaultMarkdownComponents,
  a: ({ href, children, onClick, ...props }) => {
    const raw = (href || '').trim();
    if (raw === './README.en.md' || raw === 'README.en.md') {
      return (
        <a
          href="#/docs/en"
          onClick={(e) => {
            onClick?.(e);
            window.location.hash = '#/docs/en';
            e.preventDefault();
          }}
          {...props}
        >
          {children}
        </a>
      );
    }
    if (raw === './README.md' || raw === 'README.md') {
      return (
        <a
          href="#/docs"
          onClick={(e) => {
            onClick?.(e);
            window.location.hash = '#/docs';
            e.preventDefault();
          }}
          {...props}
        >
          {children}
        </a>
      );
    }
    if (raw && !/^(?:https?:|mailto:|#)/i.test(raw)) {
      const clean = raw.replace(/^\.\//, '');
      return (
        <a
          href={`${GITHUB.blobMain}/${clean}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          {...props}
        >
          {children}
        </a>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} {...props}>
        {children}
      </a>
    );
  },
  code: ({ className, children, node, ...props }) => {
    const pos = (node as { position?: { start: { line: number }; end: { line: number } } } | undefined)
      ?.position;
    const isMultiline = !!pos && pos.start.line !== pos.end.line;
    const isBlock = (className ? /language-/.test(className) : false) || isMultiline;
    if (!isBlock) {
      return <code {...props}>{children}</code>;
    }
    const text = codeText(children);
    const lang = className?.replace(/^language-/, '') || 'code';
    return (
      <div className="doc-code">
        <div className="code-meta">
          <span>{lang}</span>
          <CopyButton text={text} />
        </div>
        <pre>
          <code className={className} {...props}>
            {children}
          </code>
        </pre>
      </div>
    );
  },
  pre: ({ children }) => <>{children}</>,
};

export default docsMarkdownComponents;
