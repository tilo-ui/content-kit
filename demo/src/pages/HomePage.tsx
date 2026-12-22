/**
 * HomePage — 概览：Hero + 八个入口索引卡 + 能力证据 + 下一步入口
 */
import { CONTENT_KIT_VERSION } from '@tilo-ui/content-kit/theme';
import { INSTALL_SNIPPETS } from '../data/snippets';
import { HOME_ENTRIES } from '../navigation';
import { RepoLinks } from '../components/RepoLinks';
import ProofSection from '../components/ProofSection';

export function HomePage() {
  return (
    <>
      <section className="hero">
        <p className="kicker">@tilo-ui/content-kit · v{CONTENT_KIT_VERSION}</p>
        <h1>
          <span>把 AI 的输出，</span>
          <span>变成可编辑的文档。</span>
        </h1>
        <p className="lede">
          一套按需引入、零捆绑的内容渲染与编辑 SDK。八个公开入口各自独立成页：
          每一页都能动手试参数，也能直接拿走最小接入代码。
        </p>
        <div className="hero-actions">
          <a className="btn primary" href="#/markdown">
            从流式渲染开始
          </a>
          <a className="btn ghost" href="#/start">
            开发接入
          </a>
          <RepoLinks variant="buttons" />
        </div>
        <code className="hero-install">{INSTALL_SNIPPETS.pnpm}</code>
      </section>

      <section className="home-entries" aria-labelledby="entries-title">
        <div className="section-head">
          <p className="step">八个入口 · 各有一页</p>
          <h2 id="entries-title">按入口挑，不用在一页里翻。</h2>
          <p className="section-sub">
            每个入口只展示自己：独立演示、可调参数、关键 API 与代码参考都在同一页。
          </p>
        </div>
        <div className="entry-grid">
          {HOME_ENTRIES.map((item, index) => (
            <a className="entry-item" href={`#${item.path}`} key={item.id}>
              <span className="entry-item-top">
                <code className="entry-badge">{item.entry}</code>
                <span className="entry-index">{String(index + 1).padStart(2, '0')}</span>
              </span>
              <h3>{item.label}</h3>
              <p>{item.blurb}</p>
              {item.api ? <code className="entry-api">{item.api}</code> : null}
              <span className="entry-go" aria-hidden="true">
                打开演示 →
              </span>
            </a>
          ))}
        </div>
      </section>

      <ProofSection />

      <section className="home-next" aria-label="更多入口">
        <div className="home-next-links">
          <a className="home-next-link" href="#/scenarios">
            <strong>按场景接入</strong>
            <span>售后客服、会议纪要、技术文档、法律文书四类场景怎么接</span>
          </a>
          <a className="home-next-link" href="#/start">
            <strong>开发接入</strong>
            <span>包名、安装命令与最小流式接入片段</span>
          </a>
          <a className="home-next-link" href="#/docs">
            <strong>使用文档</strong>
            <span>完整 README，由本包 MarkdownContent 渲染</span>
          </a>
        </div>
      </section>
    </>
  );
}

export default HomePage;