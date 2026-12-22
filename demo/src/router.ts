/**
 * router — 极简 hash 路由（无第三方依赖）
 *
 * GitHub Pages 是静态托管，path 路由需要服务端 rewrite；hash 路由（#/markdown）
 * 在任意静态托管与本地开发下都能直接刷新直达。旧单页锚点（#demo / #tiptap /
 * #docs 等）在这里映射为新路径并在地址栏收敛，兼容之前的分享链接。
 */
import { useEffect, useState } from 'react';

/** 旧单页锚点 → 新路由路径 */
const LEGACY_ALIASES: Record<string, string> = {
  top: '/',
  entries: '/',
  proof: '/',
  demo: '/markdown',
  markdown: '/markdown',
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

/** 把 location.hash 归一化为以 / 开头的路由路径 */
export function normalizePath(hash: string): string {
  const raw = hash.replace(/^#/, '').trim();
  if (!raw) return '/';
  if (!raw.startsWith('/')) {
    const legacy = LEGACY_ALIASES[raw];
    return legacy ?? `/${raw}`;
  }
  const path = raw.split('?')[0];
  return path.length > 1 ? path.replace(/\/+$/, '') : '/';
}

/**
 * 读取当前路由路径，并把旧锚点 / 非规范 hash 就地收敛为 #<path>。
 * 必须在 hashchange 事件回调里同步调用（而不是等 React 提交后的 effect），
 * 否则连续两次导航时旧 state 的 effect 会把新 hash 覆写回去。
 */
function readRoute(): string {
  const hash = window.location.hash;
  const path = normalizePath(hash);
  const canonical = `#${path}`;
  if (hash && hash !== canonical) {
    window.history.replaceState(null, '', canonical);
  }
  return path;
}

/** 订阅 hashchange，返回当前路由路径 */
export function useHashRoute(): string {
  const [path, setPath] = useState(() => readRoute());

  useEffect(() => {
    const sync = () => setPath(readRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return path;
}