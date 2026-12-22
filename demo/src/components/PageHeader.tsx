/**
 * PageHeader — 每个功能页的页眉、试用提示与上下页翻页
 *
 * 页眉统一呈现：入口徽章（如 /markdown）+ 所属分组 kicker + 页面标题 + 导语；
 * TryBox 是可选的操作提示卡（告诉读者这一页具体可以动手试什么）；
 * PagePager 按 PAGER_PATHS 的阅读顺序给出上一页 / 下一页。
 */
import type { ReactNode } from 'react';
import { ALL_ITEMS, PAGER_PATHS, getGroupTitle, type NavItem } from '../navigation';

export function PageHeader({ item, children }: { item: NavItem; children?: ReactNode }) {
  return (
    <header className="page-head">
      <p className="page-kicker">
        {item.entry ? <code className="entry-badge">{item.entry}</code> : null}
        <span className="page-kicker-text">{getGroupTitle(item.id)}</span>
      </p>
      <h1>{item.label}</h1>
      <p className="page-lede">{item.blurb}</p>
      {children}
    </header>
  );
}

export function TryBox({ title = '可以这样试', items }: { title?: string; items: string[] }) {
  return (
    <div className="try-box">
      <p className="try-box-title">{title}</p>
      <ul className="try-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function PagePager({ path }: { path: string }) {
  const index = PAGER_PATHS.indexOf(path);
  if (index < 0) return null;

  const byPath = (target: string) => ALL_ITEMS.find((item) => item.path === target);
  const prev = index > 0 ? byPath(PAGER_PATHS[index - 1]) : undefined;
  const next = index < PAGER_PATHS.length - 1 ? byPath(PAGER_PATHS[index + 1]) : undefined;
  if (!prev && !next) return null;

  return (
    <nav className="page-pager" aria-label="翻页">
      {prev ? (
        <a className="pager-link pager-prev" href={`#${prev.path}`}>
          <span className="pager-dir">← 上一页</span>
          <strong>{prev.label}</strong>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className="pager-link pager-next" href={`#${next.path}`}>
          <span className="pager-dir">下一页 →</span>
          <strong>{next.label}</strong>
        </a>
      ) : null}
    </nav>
  );
}