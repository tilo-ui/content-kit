/**
 * ToolbarMenuGroup — 工具栏按类别折叠菜单组组件
 *
 * 职责：将同一类别的功能按钮（如加粗/斜体/删除线、H1–H3、左中右对齐、
 * 有序/无序列表）折叠为单个触发按钮，点击后向下展开菜单面板选择具体操作。
 *
 * 架构规范：
 *   1. 触发器常显（带代表图标 + 右下角折叠角标），菜单项常驻工具栏 DOM 树
 *      （关闭时 `hidden`），保证宿主基于 data-testid 的选择器与容器级变体隐藏
 *      逻辑不受影响；
 *   2. 菜单面板采用 fixed 定位（坐标由触发器矩形推导并钳制在视口内），
 *      不受工具栏 overflow 裁剪；
 *   3. 菜单项复用 `tk-toolbar-btn` 样式与激活态；任一项激活时触发器同步高亮；
 *   4. 点击菜单项执行操作后收起；点击外部、Esc、滚动/缩放时自动收起或重定位。
 */
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronDown } from './icons';

export interface FormatAction {
  /** 菜单项按钮后缀，拼入 data-testid（`toolbar-btn-${key}`） */
  key: string;
  /** 按钮 title 与无障碍标签 */
  title: string;
  /** 按钮图标 */
  icon: React.ReactNode;
  /** 当前是否激活（用于按钮高亮与触发器高亮） */
  active: boolean;
  /** 点击菜单项时执行的编辑器操作 */
  onClick: () => void;
}

export interface ToolbarMenuGroupProps {
  /** 分组语义标签（触发器 title 与菜单 aria-label） */
  label: string;
  /** 触发器按钮的 data-testid（如 toolbar-menu-align） */
  triggerTestId: string;
  /** 触发器主图标（建议传入当前态图标，如当前对齐方式） */
  triggerIcon: React.ReactNode;
  /** 菜单项操作列表 */
  actions: FormatAction[];
  /** 是否禁用整组（触发器与菜单项同步置灰） */
  disabled?: boolean;
  /** 激活态附加 Tailwind 类（与工具栏其余按钮一致） */
  btnActiveClass?: string;
}

const BTN_BASE = 'tk-toolbar-btn';

export function ToolbarMenuGroup({
  label,
  triggerTestId,
  triggerIcon,
  actions,
  disabled = false,
  btnActiveClass,
}: ToolbarMenuGroupProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  // Portal 挂载到 document.body：避免祖先元素存在 translate/transform 时成为 fixed 定位的包含块
  // （如居中弹窗 -translate-x-1/2 -translate-y-1/2），导致菜单坐标相对弹窗而非视口而错位
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // 菜单面板预估宽度：按钮 32px + 间距 3px + 左右 padding 8px
  const popoverWidth = actions.length * 32 + Math.max(0, actions.length - 1) * 3 + 8;

  const updateCoords = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    let left = rect.left;
    if (typeof window !== 'undefined' && left + popoverWidth > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - popoverWidth - 8);
    }
    setCoords({ top: rect.bottom + 4, left });
  };

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current && triggerRef.current.contains(target)) return;
      const menuEl = document.getElementById(`${triggerTestId}-menu`);
      if (menuEl && menuEl.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleScrollOrResize = () => {
      updateCoords();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, triggerTestId]);

  const btnClass = (active: boolean) =>
    `${BTN_BASE} ${active ? `tk-toolbar-btn--active ${btnActiveClass ?? ''}`.trim() : ''}`.trim();

  const anyActive = actions.some((a) => a.active);

  const popover = (
    <div
      id={`${triggerTestId}-menu`}
      className="tk-toolbar-menu-popover"
      role="menu"
      aria-label={label}
      hidden={!open}
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
    >
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          title={action.title}
          disabled={disabled}
          data-testid={`toolbar-btn-${action.key}`}
          onClick={() => {
            action.onClick();
            setOpen(false);
          }}
          className={btnClass(action.active)}
        >
          {action.icon}
        </button>
      ))}
    </div>
  );

  return (
    <div className="tk-toolbar-menu-group">
      <button
        ref={triggerRef}
        type="button"
        title={label}
        disabled={disabled}
        data-testid={triggerTestId}
        className={`tk-toolbar-menu-trigger ${btnClass(anyActive)}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={`${triggerTestId}-menu`}
        onClick={toggleOpen}
      >
        {triggerIcon}
        <IconChevronDown className="tk-toolbar-menu-chevron" width={9} height={9} />
      </button>

      {mounted ? createPortal(popover, document.body) : popover}
    </div>
  );
}
