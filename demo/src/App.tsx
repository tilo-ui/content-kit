/**
 * App — 多页文档站外壳：顶部导航 + 左侧入口索引 + 路由页面 + 翻页 + 页脚
 *
 * 原先把所有能力演示铺在同一个长页面里，特性之间互相稀释；现在拆成 hash
 * 路由的多页（#/markdown、#/tiptap、#/convert …），每个入口独立成页：
 *   - 左侧 SiteSidebar 负责全站入口索引与当前页高亮；
 *   - 主列按路由渲染对应页面，页底 PagePager 提供上一页 / 下一页；
 *   - 旧单页锚点（#demo 等）由 router 映射到新路径，兼容旧链接直达。
 */
import { useEffect, type ComponentType } from 'react';
import { CONTENT_KIT_VERSION } from '@tilo-ui/content-kit/theme';
import { RepoLinks } from './components/RepoLinks';
import { SiteSidebar } from './components/SiteSidebar';
import { SiteFooter } from './components/SiteFooter';
import { PagePager } from './components/PageHeader';
import { useHashRoute } from './router';
import HomePage from './pages/HomePage';
import MarkdownPage from './pages/MarkdownPage';
import MermaidPage from './pages/MermaidPage';
import ThemePage from './pages/ThemePage';
import TiptapPage from './pages/TiptapPage';
import CollabPage from './pages/CollabPage';
import ConvertPage from './pages/ConvertPage';
import ContentPage from './pages/ContentPage';
import LegalPage from './pages/LegalPage';
import ScenariosPage from './pages/ScenariosPage';
import StartPage from './pages/StartPage';
import DocsPage from './pages/DocsPage';
import BoundsPage from './pages/BoundsPage';

const PAGES: Record<string, ComponentType> = {
  '/': HomePage,
  '/markdown': MarkdownPage,
  '/mermaid': MermaidPage,
  '/theme': ThemePage,
  '/tiptap': TiptapPage,
  '/collab': CollabPage,
  '/convert': ConvertPage,
  '/content': ContentPage,
  '/legal': LegalPage,
  '/scenarios': ScenariosPage,
  '/start': StartPage,
  '/docs': DocsPage,
  '/bounds': BoundsPage,
};

function NotFound({ path }: { path: string }) {
  return (
    <section className="page-404">
      <p className="kicker">404</p>
      <h1>没有这个入口</h1>
      <p className="page-lede">
        路径 <code>#{path}</code> 不在本站页面列表里，可以从左侧入口索引重新挑一个。
      </p>
      <a className="btn primary" href="#/">
        回到概览
      </a>
    </section>
  );
}

export function App() {
  const path = useHashRoute();
  const Page = PAGES[path];

  // 切页回到顶部（hash 路由不会自动重置滚动位置）
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <a className="nav-brand" href="#/">
            <span className="nav-name">@tilo-ui/content-kit</span>
            <span className="nav-version">v{CONTENT_KIT_VERSION}</span>
          </a>
          <nav className="nav-links" aria-label="主导航">
            <a href="#/markdown">流式渲染</a>
            <a href="#/tiptap">编辑器</a>
            <a href="#/start">开发接入</a>
            <a href="#/docs">文档</a>
            <RepoLinks variant="nav" />
          </nav>
        </div>
      </header>

      <div className="site">
        <div className="shell">
          <SiteSidebar path={path} />
          <main className="main">
            {Page ? <Page /> : <NotFound path={path} />}
            {Page ? <PagePager path={path} /> : null}
            <SiteFooter />
          </main>
        </div>
      </div>
    </>
  );
}

export default App;