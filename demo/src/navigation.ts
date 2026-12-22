/**
 * navigation — 多页 Demo 的站点地图与导航数据
 *
 * 唯一事实源：左侧入口索引、首页入口卡片、页面标题与上下页翻页都从这里取。
 * path 为 hash 路由路径（不含 #），entry 是 SDK 的公开子入口名（无 exports
 * 对应项的辅助页如 /start、/docs 不设 entry）。
 */
export interface NavItem {
  id: string;
  path: string;
  /** SDK 公开子入口路径徽章，如 /markdown；辅助页面留空 */
  entry?: string;
  /** 页面标题 / 导航文案 */
  label: string;
  /** 一句话说明：首页卡片与页面导语共用 */
  blurb: string;
  /** 关键 API 名（仅首页入口卡片展示） */
  api?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: '开始',
    items: [
      {
        id: 'home',
        path: '/',
        label: '概览',
        blurb: '八个公开入口的总览与快速起点。',
      },
      {
        id: 'start',
        path: '/start',
        label: '开发接入',
        blurb: '安装命令与最小流式接入片段，各入口彼此独立、按需引入。',
      },
      {
        id: 'docs',
        path: '/docs',
        label: '使用文档',
        blurb: '完整 README：入口职责表、安装、SSE 对接与参与约定。',
      },
    ],
  },
  {
    title: '渲染',
    items: [
      {
        id: 'markdown',
        path: '/markdown',
        entry: '/markdown',
        label: '流式渲染',
        blurb: 'SSE token 流实时渲染为打字机 Markdown，流式前缀与静态终稿同源。',
        api: 'StreamingMarkdown / MarkdownContent',
      },
      {
        id: 'mermaid',
        path: '/mermaid',
        entry: '/mermaid',
        label: 'Mermaid 图表',
        blurb: '代码围栏按需渲染为 SVG：未闭合先占位，语法错误回退源码。',
        api: 'MermaidDiagram',
      },
      {
        id: 'theme',
        path: '/theme',
        entry: '/theme',
        label: '主题 token',
        blurb: '白名单校验后注入 --tk-* CSS 变量，运行时换肤不重建样式表。',
        api: 'themeStyle',
      },
    ],
  },
  {
    title: '编辑与协同',
    items: [
      {
        id: 'tiptap',
        path: '/tiptap',
        entry: '/tiptap',
        label: '富文本编辑器',
        blurb: '开箱即用的 RichEditor 与工具栏、语音输入、可持久化列宽的表格。',
        api: 'RichEditor / EditorToolbar',
      },
      {
        id: 'collab',
        path: '/collab',
        entry: '/collab',
        label: '协同编辑',
        blurb: 'Yjs 双编辑器同步，人与 AI 的撤销栈互不污染。',
        api: 'createIsolatedUndoManagers',
      },
    ],
  },
  {
    title: '内容处理',
    items: [
      {
        id: 'convert',
        path: '/convert',
        entry: '/convert',
        label: '双向转换',
        blurb: 'Markdown ⇄ HTML：编辑器粘贴与 Word 回读的纯函数转换。',
        api: 'ensureHtml / htmlToMarkdown',
      },
      {
        id: 'content',
        path: '/content',
        entry: '/content',
        label: '形态判定与清洗',
        blurb: 'HTML / Markdown 判定、白名单清洗与表格列宽算法。',
        api: 'sanitizeHtml / isMarkdown',
      },
      {
        id: 'legal',
        path: '/legal',
        entry: '/legal',
        label: '法律文书规则',
        blurb: '中文公文的标题去重、小标题加粗与章节层级归一化。',
        api: 'normalizeLegalMarkdown',
      },
    ],
  },
  {
    title: '参考',
    items: [
      {
        id: 'scenarios',
        path: '/scenarios',
        label: '按场景接入',
        blurb: '同一套入口落到售后客服、会议纪要、技术文档与法律文书四类场景。',
      },
      {
        id: 'bounds',
        path: '/bounds',
        label: '范围与边界',
        blurb: '如实说明本站演示的边界：合成数据流、内存 Mock 与规则适用范围。',
      },
    ],
  },
];

/** 全部导航条目（扁平顺序即侧栏顺序） */
export const ALL_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

/** 按 id 取条目；调用方保证 id 存在 */
export function getNavItem(id: string): NavItem {
  const item = ALL_ITEMS.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown nav item: ${id}`);
  return item;
}

/** 入口所属分组标题（页面标题区 kicker 用） */
export function getGroupTitle(id: string): string {
  return NAV_GROUPS.find((group) => group.items.some((item) => item.id === id))?.title ?? '参考';
}

/** 首页「入口索引」卡片顺序：先讲核心渲染与编辑器，再讲内容处理与协同 */
const HOME_ENTRY_IDS = [
  'markdown',
  'tiptap',
  'mermaid',
  'convert',
  'content',
  'legal',
  'collab',
  'theme',
] as const;

export const HOME_ENTRIES: NavItem[] = HOME_ENTRY_IDS.map((id) => getNavItem(id));

/** 上一页 / 下一页的阅读顺序（覆盖全部页面） */
export const PAGER_PATHS: string[] = [
  '/',
  '/markdown',
  '/mermaid',
  '/tiptap',
  '/convert',
  '/content',
  '/legal',
  '/collab',
  '/theme',
  '/scenarios',
  '/start',
  '/docs',
  '/bounds',
];