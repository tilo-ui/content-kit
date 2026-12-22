/**
 * SiteSidebar — 左侧入口索引（多页导航）
 *
 * 按「开始 / 渲染 / 编辑与协同 / 内容处理 / 参考」分组列出全部页面；
 * 当前页高亮（aria-current="page"）。宽屏吸顶，窄屏折叠为横向滚动的胶囊条。
 */
import { NAV_GROUPS } from '../navigation';

export function SiteSidebar({ path }: { path: string }) {
  return (
    <aside className="sidebar" aria-label="功能导航">
      <nav>
        {NAV_GROUPS.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-group-title">{group.title}</p>
            <ul className="sidebar-list">
              {group.items.map((item) => {
                const active = item.path === path;
                return (
                  <li key={item.id}>
                    <a
                      className={`sidebar-link${active ? ' active' : ''}`}
                      href={`#${item.path}`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <span>{item.label}</span>
                      {item.entry ? <code className="sidebar-entry">{item.entry}</code> : null}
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