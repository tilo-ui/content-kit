/**
 * StartSection — 开发接入（安装命令 + 最小流式接入）
 *
 * 页面标题由外层 PageHeader 提供；本组件只负责两栏内容：
 * 左列安装命令走 InstallTabs（pnpm / npm / yarn 等价切换，默认 pnpm），
 * 右列给出最小流式接入片段。命令字符串统一来自 data/snippets 的
 * INSTALL_SNIPPETS，避免与 Hero 各写一份。
 */
import { CodeSample } from './CodeSample';
import { InstallTabs } from './InstallTabs';
import { SNIPPETS } from '../data/snippets';

export function StartSection() {
  return (
    <section className="start-grid" aria-label="安装与最小接入">
      <div className="start-col">
        <span className="pane-label">安装</span>
        <InstallTabs className="start-install" />
        <p className="start-note">
          包名 <code>@tilo-ui/content-kit</code>。React、Tiptap、Yjs、mermaid 等由宿主提供
          （peerDependencies），SDK 不打包它们；入口彼此独立，用哪块引哪块。
        </p>
      </div>
      <CodeSample label="最小流式接入" code={SNIPPETS.start} />
    </section>
  );
}

export default StartSection;