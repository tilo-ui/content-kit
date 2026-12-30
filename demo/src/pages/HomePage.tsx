/**
 * HomePage — 概览：Hero + 九个入口索引卡 + 能力证据 + 下一步入口（中英双语）
 */
import { CONTENT_KIT_VERSION } from '@tilo-ui/content-kit/theme';
import { INSTALL_SNIPPETS } from '../data/snippets';
import { useLocale } from '../i18n';
import { HOME_ENTRIES, getLocalizedNavItem } from '../navigation';
import { buildRouteHref } from '../router';
import { RepoLinks } from '../components/RepoLinks';
import ProofSection from '../components/ProofSection';

export function HomePage() {
  const locale = useLocale();
  const isEn = locale === 'en';

  return (
    <>
      <section className="hero">
        <p className="kicker">@tilo-ui/content-kit · v{CONTENT_KIT_VERSION}</p>
        <h1>
          <span>{isEn ? 'Turn AI output' : '把 AI 的输出，'}</span>
          <span>{isEn ? 'into editable documents.' : '变成可编辑的文档。'}</span>
        </h1>
        <p className="lede">
          {isEn
            ? 'An on-demand, zero-bundling content rendering and editing SDK. Nine public entry points each have their own interactive page with live controls and copyable integration code.'
            : '一套按需引入、零捆绑的内容渲染与编辑 SDK。九个公开入口各自独立成页：每一页都能动手试参数，也能直接拿走最小接入代码。'}
        </p>
        <div className="hero-actions">
          <a className="btn primary" href={buildRouteHref('/markdown', locale)}>
            {isEn ? 'Start with Streaming' : '从流式渲染开始'}
          </a>
          <a className="btn ghost" href={buildRouteHref('/start', locale)}>
            {isEn ? 'Get Started' : '开发接入'}
          </a>
          <RepoLinks variant="buttons" />
        </div>
        <code className="hero-install">{INSTALL_SNIPPETS.pnpm}</code>
      </section>

      <section className="home-entries" aria-labelledby="entries-title">
        <div className="section-head">
          <p className="step">{isEn ? 'Nine Entries · One Page Each' : '九个入口 · 各有一页'}</p>
          <h2 id="entries-title">
            {isEn ? 'Pick the entry you need, skip the scroll.' : '按入口挑，不用在一页里翻。'}
          </h2>
          <p className="section-sub">
            {isEn
              ? 'Each entry lives on its own page with an interactive demo, tunable controls, key APIs, and code references.'
              : '每个入口只展示自己：独立演示、可调参数、关键 API 与代码参考都在同一页。'}
          </p>
        </div>
        <div className="entry-grid">
          {HOME_ENTRIES.map((item, index) => {
            const display = getLocalizedNavItem(item, locale);
            return (
              <a className="entry-item" href={buildRouteHref(item.path, locale)} key={item.id}>
                <span className="entry-item-top">
                  <code className="entry-badge">{display.entry}</code>
                  <span className="entry-index">{String(index + 1).padStart(2, '0')}</span>
                </span>
                <h3>{display.label}</h3>
                <p>{display.blurb}</p>
                {display.api ? <code className="entry-api">{display.api}</code> : null}
                <span className="entry-go" aria-hidden="true">
                  {isEn ? 'Open demo →' : '打开演示 →'}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="chapter" id="agent-era" aria-labelledby="agent-era-title">
        <div className="chapter-head">
          <p className="step">{isEn ? 'AI Agent Era' : 'AI Agent 时代'}</p>
          <h2 id="agent-era-title">
            {isEn
              ? 'Built for deliverables, not just chat bubbles.'
              : '面向可交付文档，而非聊天气泡。'}
          </h2>
          <p className="lede">
            {isEn
              ? 'When AI agents move from Q&A to producing contracts, specs, tables, diagrams, and Word redlines, teams repeatedly rebuild the same fragile content layer. @tilo-ui/content-kit packages that layer into composable, tested building blocks.'
              : '当 AI Agent 从问答走向生成方案、合同、复杂表格、架构图与 Word 修订稿时，几乎每个团队都会重复补同一层脆弱的内容胶水。@tilo-ui/content-kit 把这层基础设施沉淀成按需组合的开源积木。'}
          </p>
        </div>
        <div className="proof-list">
          <article className="proof-item">
            <h3>
              {isEn
                ? 'From chat replies to structured deliverables'
                : '输出形态从“聊天气泡”升级为“可交付文档”'}
            </h3>
            <p>
              {isEn
                ? 'Handles long-form Markdown, mid-stream tables, Mermaid diagrams, merged Word headers, and tracked-change reviews that standard chat renderers drop or break.'
                : '稳定承接长文 Markdown、流式半成品表格、Mermaid 图表、Word 合并表头与修订批注，避免普通聊天框在中途截断与复杂样式上频繁崩坏。'}
            </p>
          </article>
          <article className="proof-item">
            <h3>
              {isEn
                ? 'Closes the full human-agent loop'
                : '打通人机协作完整闭环'}
            </h3>
            <p>
              {isEn
                ? 'Connects SSE streaming (/markdown), Word review and redline compare (/docx), human editing and Yjs undo isolation (/tiptap + /collab), and clean round-trip conversion (/convert + /content).'
                : '从 SSE 流式输出（/markdown）、Word 审阅与修订对比（/docx）、人机协同编辑与撤销隔离（/tiptap + /collab），到 HTML ⇄ Markdown 双向回写（/convert + /content），覆盖生成、审阅、编辑到入库全链路。'}
            </p>
          </article>
          <article className="proof-item">
            <h3>
              {isEn
                ? 'Reliable plumbing instead of ad-hoc fixes'
                : '把重复踩坑的脆弱胶水沉淀为基础设施'}
            </h3>
            <p>
              {isEn
                ? 'Flicker-free stream-to-final rendering, allow-list HTML/URL sanitization, injection-safe --tk-* theme contracts, and parity-checked table widths — tested once and reused everywhere.'
                : '未闭合语法自动补全与零闪烁切换、白名单 HTML / URL 安全过滤、可下发但防注入的 --tk-* 主题契约、前后端一致的表格列宽分配，一次性做好并有自动化测试护航。'}
            </p>
          </article>
          <article className="proof-item">
            <h3>
              {isEn
                ? 'Pick only what you need, zero lock-in'
                : '按需组合、零捆绑、零业务绑定'}
            </h3>
            <p>
              {isEn
                ? 'Nine independent entry points with optional peerDependencies. Use /markdown or /docx standalone without bundling editors, collaboration libraries, or domain-specific rules.'
                : '9 个独立子入口与可选 peerDependencies。只用流式渲染就只引 /markdown，只做 Word 审阅就只引 /docx，不强绑编辑器、协同库或特定行业规则。'}
            </p>
          </article>
        </div>
      </section>

      <ProofSection />

      <section className="home-next" aria-label={isEn ? 'More pages' : '更多入口'}>
        <div className="home-next-links">
          <a className="home-next-link" href={buildRouteHref('/scenarios', locale)}>
            <strong>{isEn ? 'Scenarios' : '按场景接入'}</strong>
            <span>
              {isEn
                ? 'Customer support, meeting notes, technical docs, and legal workflows.'
                : '售后客服、会议纪要、技术文档、法律文书四类场景怎么接'}
            </span>
          </a>
          <a className="home-next-link" href={buildRouteHref('/start', locale)}>
            <strong>{isEn ? 'Get Started' : '开发接入'}</strong>
            <span>
              {isEn
                ? 'Package name, install commands, and minimal streaming snippet.'
                : '包名、安装命令与最小流式接入片段'}
            </span>
          </a>
          <a className="home-next-link" href={buildRouteHref('/docs', locale)}>
            <strong>{isEn ? 'Docs' : '使用文档'}</strong>
            <span>
              {isEn
                ? 'Full README rendered by MarkdownContent itself.'
                : '完整 README，由本包 MarkdownContent 渲染'}
            </span>
          </a>
        </div>
      </section>
    </>
  );
}

export default HomePage;
