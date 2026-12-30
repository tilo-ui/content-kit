/**
 * App — 多页文档站外壳：顶部导航（含全局中英切换）+ 左侧入口索引 + 路由页面 + 翻页 + 页脚
 */
import { useEffect, type ComponentType } from 'react';
import { CONTENT_KIT_VERSION } from '@tilo-ui/content-kit/theme';
import { RepoLinks } from './components/RepoLinks';
import { SiteSidebar } from './components/SiteSidebar';
import { SiteFooter } from './components/SiteFooter';
import { PagePager } from './components/PageHeader';
import { LocaleContext } from './i18n';
import { buildRouteHref, useRoute } from './router';
import HomePage from './pages/HomePage';
import MarkdownPage from './pages/MarkdownPage';
import DocxPage from './pages/DocxPage';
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
  '/docx': DocxPage,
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

function NotFound({ path, locale }: { path: string; locale: 'zh' | 'en' }) {
  const isEn = locale === 'en';
  return (
    <section className="page-404">
      <p className="kicker">404</p>
      <h1>{isEn ? 'Page not found' : '没有这个入口'}</h1>
      <p className="page-lede">
        {isEn ? (
          <>
            Route <code>#{path}</code> is not listed on this site. Pick an entry from the sidebar.
          </>
        ) : (
          <>
            路径 <code>#{path}</code> 不在本站页面列表里，可以从左侧入口索引重新挑一个。
          </>
        )}
      </p>
      <a className="btn primary" href={buildRouteHref('/', locale)}>
        {isEn ? 'Back to overview' : '回到概览'}
      </a>
    </section>
  );
}

export function App() {
  const { path, locale } = useRoute();
  const Page = PAGES[path];
  const isEn = locale === 'en';

  // 切页回到顶部（hash 路由不会自动重置滚动位置）
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path, locale]);

  // 同步文档语言属性
  useEffect(() => {
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
  }, [isEn]);

  const targetBasePath = Page ? path : '/';

  return (
    <LocaleContext.Provider value={locale}>
      <header className="nav">
        <div className="nav-inner">
          <a className="nav-brand" href={buildRouteHref('/', locale)}>
            <span className="nav-name">@tilo-ui/content-kit</span>
            <span className="nav-version">v{CONTENT_KIT_VERSION}</span>
          </a>
          <nav className="nav-links" aria-label={isEn ? 'Primary navigation' : '主导航'}>
            <a href={buildRouteHref('/markdown', locale)}>{isEn ? 'Streaming' : '流式渲染'}</a>
            <a href={buildRouteHref('/docx', locale)}>{isEn ? 'Word Review' : 'Word 审阅'}</a>
            <a href={buildRouteHref('/tiptap', locale)}>{isEn ? 'Editor' : '编辑器'}</a>
            <a href={buildRouteHref('/start', locale)}>{isEn ? 'Get Started' : '开发接入'}</a>
            <a href={buildRouteHref('/docs', locale)}>{isEn ? 'Docs' : '文档'}</a>
            <div className="lang-switch" role="group" aria-label={isEn ? 'Language switcher' : '语言切换'}>
              <a
                className={`lang-switch-link${!isEn ? ' active' : ''}`}
                href={buildRouteHref(targetBasePath, 'zh')}
                aria-current={!isEn ? 'true' : undefined}
              >
                中文
              </a>
              <a
                className={`lang-switch-link${isEn ? ' active' : ''}`}
                href={buildRouteHref(targetBasePath, 'en')}
                aria-current={isEn ? 'true' : undefined}
              >
                EN
              </a>
            </div>
            <RepoLinks variant="nav" />
          </nav>
        </div>
      </header>

      <div className="site">
        <div className="shell">
          <SiteSidebar path={path} locale={locale} />
          <main className="main">
            {Page ? <Page /> : <NotFound path={path} locale={locale} />}
            {Page ? <PagePager path={path} locale={locale} /> : null}
            <SiteFooter />
          </main>
        </div>
      </div>
    </LocaleContext.Provider>
  );
}

export default App;
