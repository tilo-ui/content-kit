/**
 * PageHeader — 每个功能页的页眉、试用提示与上下页翻页（支持全局中英双语）
 */
import type { ReactNode } from 'react';
import { useLocale } from '../i18n';
import {
  ALL_ITEMS,
  PAGER_PATHS,
  getGroupTitle,
  getLocalizedGroupTitle,
  getLocalizedNavItem,
  type NavItem,
} from '../navigation';
import { buildRouteHref } from '../router';

export function PageHeader({
  item,
  locale,
  extra,
  children,
}: {
  item: NavItem;
  locale?: 'zh' | 'en';
  extra?: ReactNode;
  children?: ReactNode;
}) {
  const ctxLocale = useLocale();
  const effectiveLocale = locale ?? ctxLocale;
  const display = getLocalizedNavItem(item, effectiveLocale);
  const groupTitle = getLocalizedGroupTitle(getGroupTitle(item.id), effectiveLocale);
  return (
    <header className="page-head">
      <div className="page-kicker-row">
        <p className="page-kicker">
          {display.entry ? <code className="entry-badge">{display.entry}</code> : null}
          <span className="page-kicker-text">{groupTitle}</span>
        </p>
        {extra}
      </div>
      <h1>{display.label}</h1>
      <p className="page-lede">{display.blurb}</p>
      {children}
    </header>
  );
}

export function TryBox({ title, items }: { title?: string; items: string[] }) {
  const locale = useLocale();
  const resolvedTitle = title ?? (locale === 'en' ? 'Try these' : '可以这样试');
  return (
    <div className="try-box">
      <p className="try-box-title">{resolvedTitle}</p>
      <ul className="try-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function PagePager({ path, locale }: { path: string; locale?: 'zh' | 'en' }) {
  const ctxLocale = useLocale();
  const effectiveLocale = locale ?? ctxLocale;
  const normalizedPath =
    path === '/en' ? '/' : path.endsWith('/en') ? path.slice(0, -3) || '/' : path;
  const index = PAGER_PATHS.indexOf(normalizedPath);
  if (index < 0) return null;

  const byPath = (target: string) => {
    const found = ALL_ITEMS.find((item) => item.path === target);
    return found ? getLocalizedNavItem(found, effectiveLocale) : undefined;
  };
  const prev = index > 0 ? byPath(PAGER_PATHS[index - 1]) : undefined;
  const next = index < PAGER_PATHS.length - 1 ? byPath(PAGER_PATHS[index + 1]) : undefined;
  if (!prev && !next) return null;

  const prevLabel = effectiveLocale === 'en' ? '← Previous' : '← 上一页';
  const nextLabel = effectiveLocale === 'en' ? 'Next →' : '下一页 →';
  const navLabel = effectiveLocale === 'en' ? 'Pagination' : '翻页';

  return (
    <nav className="page-pager" aria-label={navLabel}>
      {prev ? (
        <a className="pager-link pager-prev" href={buildRouteHref(prev.path, effectiveLocale)}>
          <span className="pager-dir">{prevLabel}</span>
          <strong>{prev.label}</strong>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className="pager-link pager-next" href={buildRouteHref(next.path, effectiveLocale)}>
          <span className="pager-dir">{nextLabel}</span>
          <strong>{next.label}</strong>
        </a>
      ) : null}
    </nav>
  );
}
