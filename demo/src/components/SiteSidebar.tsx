/**
 * SiteSidebar — 左侧入口索引（全站中英双语多页导航）
 */
import { useLocale } from '../i18n';
import { NAV_GROUPS, getLocalizedGroupTitle, getLocalizedNavItem } from '../navigation';
import { buildRouteHref } from '../router';

export function SiteSidebar({ path, locale }: { path: string; locale?: 'zh' | 'en' }) {
  const ctxLocale = useLocale();
  const effectiveLocale = locale ?? ctxLocale;
  const isEn = effectiveLocale === 'en';
  const activePath = path === '/en' ? '/' : path.endsWith('/en') ? path.slice(0, -3) || '/' : path;

  return (
    <aside className="sidebar" aria-label={isEn ? 'Feature navigation' : '功能导航'}>
      <nav>
        {NAV_GROUPS.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-group-title">{getLocalizedGroupTitle(group.title, effectiveLocale)}</p>
            <ul className="sidebar-list">
              {group.items.map((item) => {
                const display = getLocalizedNavItem(item, effectiveLocale);
                const active = item.path === activePath;
                return (
                  <li key={item.id}>
                    <a
                      className={`sidebar-link${active ? ' active' : ''}`}
                      href={buildRouteHref(item.path, effectiveLocale)}
                      aria-current={active ? 'page' : undefined}
                    >
                      <span>{display.label}</span>
                      {display.entry ? <code className="sidebar-entry">{display.entry}</code> : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

export default SiteSidebar;
