/**
 * CodeSample — 参考代码片段卡片（对齐 demo 的 ui/CodeSample）
 */
import { useState } from 'react';
import { useLocale } from '../i18n';

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const locale = useLocale();
  const isEn = locale === 'en';
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={`btn ghost sm ${className ?? ''}`.trim()}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          window.setTimeout(() => setOk(false), 1600);
        } catch {
          setOk(false);
        }
      }}
    >
      {ok ? (isEn ? 'Copied' : '已复制') : isEn ? 'Copy' : '复制'}
    </button>
  );
}

export function CodeSample({ code, label }: { code: string; label?: string }) {
  const locale = useLocale();
  return (
    <div className="code-block">
      <div className="code-meta">
        <span>{label ?? (locale === 'en' ? 'Example' : '示例')}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default CodeSample;
