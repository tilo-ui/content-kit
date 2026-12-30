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
