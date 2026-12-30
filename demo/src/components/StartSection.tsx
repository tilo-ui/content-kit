/**
 * StartSection — 开发接入（安装命令 + 最小流式接入，中英双语）
 */
import { useLocale } from '../i18n';
import { CodeSample } from './CodeSample';
import { InstallTabs } from './InstallTabs';
import { SNIPPETS } from '../data/snippets';

export function StartSection() {
  const isEn = useLocale() === 'en';

  return (
    <section className="start-grid" aria-label={isEn ? 'Install and quick start' : '安装与最小接入'}>
      <div className="start-col">
        <span className="pane-label">{isEn ? 'Install' : '安装'}</span>
        <InstallTabs className="start-install" />
        <p className="start-note">
          {isEn ? (
            <>
              Package name <code>@tilo-ui/content-kit</code>. React, Tiptap, Yjs, mermaid, and
              docxodus are optional peerDependencies provided by the host and never bundled. Import
              only the entry points you use.
            </>
          ) : (
            <>
              包名 <code>@tilo-ui/content-kit</code>。React、Tiptap、Yjs、mermaid 等由宿主提供
              （peerDependencies），SDK 不打包它们；入口彼此独立，用哪块引哪块。
            </>
          )}
        </p>
      </div>
      <CodeSample label={isEn ? 'Minimal streaming setup' : '最小流式接入'} code={SNIPPETS.start} />
    </section>
  );
}

export default StartSection;
