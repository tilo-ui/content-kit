/**
 * router — 极简 hash 路由（支持全站 #/<page> 与 #/<page>/en 中英双语）
 *
 * GitHub Pages 是静态托管，path 路由需要服务端 rewrite；hash 路由在任意静态托管
 * 与本地开发下都能直接刷新直达。旧单页锚点（#demo / #tiptap / #docs 等）、
 * 前缀形式（#/en/<page>）与查询参数（?lang=en）均在此归一化。
 */
import { useEffect, useState } from 'react';
import type { DemoLocale } from './i18n';

export interface RouteState {
  /** 归一化后的基础路由路径（不含 /en 后缀），如 '/'、'/markdown'、'/docx' */
  path: string;
  /** 当前页面语言 */
  locale: DemoLocale;
  /** 规范 hash 路径（不含 #），如 '/markdown' 或 '/markdown/en' 或 '/en' */
  rawPath: string;
}

/** 旧单页锚点 → 新路由路径 */
const LEGACY_ALIASES: Record<string, string> = {
  top: '/',
  entries: '/',
  proof: '/',
  demo: '/markdown',
  markdown: '/markdown',
  docx: '/docx',
  'docx-en': '/docx/en',
  mermaid: '/mermaid',
  tiptap: '/tiptap',
  convert: '/convert',
  content: '/content',
  legal: '/legal',
  collab: '/collab',
  theme: '/theme',
  scenarios: '/scenarios',
  start: '/start',
  docs: '/docs',
  scope: '/bounds',
  bounds: '/bounds',
};

/** 按基准路径与语言生成规范 hash href */
export function buildRouteHref(basePath: string, locale: DemoLocale): string {
  const clean = basePath === '/' ? '/' : `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  if (locale === 'en') {
    return clean === '/' ? '#/en' : `#${clean}/en`;
  }
  return `#${clean}`;
}

/** 解析 hash 为 { path, locale, rawPath } */
export function parseRoute(hash: string): RouteState {
  const raw = hash.replace(/^#/, '').trim();
  if (!raw) {
    return { path: '/', locale: 'zh', rawPath: '/' };
  }

  let candidate = raw;
  let queryLang: DemoLocale | null = null;

  if (!candidate.startsWith('/')) {
    const [aliasPart, aliasQuery = ''] = candidate.split('?');
    if (aliasQuery) {
      const lang = new URLSearchParams(aliasQuery).get('lang');
      if (lang === 'en' || lang === 'zh') queryLang = lang;
    }
    const mapped = LEGACY_ALIASES[aliasPart];
    candidate = mapped ?? `/${aliasPart}`;
  } else {
    const [pathPart, rawQuery = ''] = candidate.split('?');
    candidate = pathPart;
    if (rawQuery) {
      const lang = new URLSearchParams(rawQuery).get('lang');
      if (lang === 'en' || lang === 'zh') queryLang = lang;
    }
  }

  let cleanPath = candidate.length > 1 ? candidate.replace(/\/+$/, '') : '/';
  let locale: DemoLocale = 'zh';

  if (cleanPath === '/en') {
    cleanPath = '/';
    locale = 'en';
  } else if (cleanPath.endsWith('/en')) {
    cleanPath = cleanPath.slice(0, -3) || '/';
    locale = 'en';
  } else if (cleanPath.startsWith('/en/')) {
    cleanPath = cleanPath.slice(3) || '/';
    locale = 'en';
  }

  if (queryLang) {
    locale = queryLang;
  }

  const rawPath = locale === 'en' ? (cleanPath === '/' ? '/en' : `${cleanPath}/en`) : cleanPath;
  return { path: cleanPath, locale, rawPath };
}

/** 把 location.hash 归一化为规范路径（兼容旧调用方） */
export function normalizePath(hash: string): string {
  return parseRoute(hash).rawPath;
}

/**
 * 读取当前路由状态，并把旧锚点 / 非规范 hash 就地收敛为 #<rawPath>。
 * 必须在 hashchange 事件回调里同步调用，避免连续两次导航时旧 state effect 覆写新 hash。
 */
function readRoute(): RouteState {
  const hash = window.location.hash;
  const state = parseRoute(hash);
  const canonical = `#${state.rawPath}`;
  if (hash && hash !== canonical) {
    window.history.replaceState(null, '', canonical);
  }
  return state;
}

/** 订阅 hashchange，返回当前完整路由状态 */
export function useRoute(): RouteState {
  const [route, setRoute] = useState<RouteState>(() => readRoute());

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return route;
}

/** 订阅 hashchange，返回当前路由路径（兼容旧调用方） */
export function useHashRoute(): string {
  return useRoute().rawPath;
}
