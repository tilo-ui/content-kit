---
trigger: model_decision
description: 前端 UI 视觉设计、Design Token、间距断点、圆角动效、三方库边界与用户界面去技术化命名空间规范。
globs: "frontend-v2/src/components/**/*, frontend-v2/src/app/**/*, frontend-v2/src/**/*.css, admin-frontend/src/**/*, sdks/tilo-content-kit/src/**/*"
---

# 前端 UI 设计规范（规则触发指针）

> **唯一完整规范 SSOT**：根目录 [`DESIGN_SPEC.md`](../../DESIGN_SPEC.md)。本文件仅保留硬性底线速查，供 AI 编辑器按 `globs` 触发（子仓与编辑器镜像均由 `infra-rules-skills-sync` 生成，禁止手工单改）。

## 核心红线速查

1. **品牌标志 SSOT**：唯一母版 `/tilo_logo_512.png`（纯金田螺壳 `#FECB0E`），经 `<BrandLogo />` 渲染；禁用“螺旋天平”误述、拼装 SVG 与拟人化修改 Logo。
2. **黄色克制（≤ 5%）**：中性基底占主体；常规主操作用中性深灰 `#1F2937` / `#111827`（暗色 `#F3F4F6` / `#27272E`）；品牌金 `--v3-yellow: #F5B92F` 禁止大面积铺底、整行染色、刺眼高亮选态或连续多个黄按钮，仅作 Logo、2px 细指示条与极微点睛。
3. **三端边界**：`frontend-v2` 用 `--v3-*`（亮 `#F1F5F9` / 暗 `#17171A`）与 `--desktop-*`（亮 `#F3F3F3`/`#FCFCFC` / 暗 `#101010`/`#161616` + `#EAEAEA`/`#262626`），禁偏蓝 Slate（`#0F172A`/`#1E293B`/`#334155`）与硬编码 Hex；`admin-frontend` 为 Ant Design Pro 紧凑后台（`colorPrimary: '#1F2937'`、`AlibabaSans`、Card 6px）；`sdks/tilo-content-kit` 用 `.tk-*` 独立隔离。
4. **圆角、字阶与动效**：圆角硬上限 `rounded-2xl`（`20px`，以 `variables.css` 为准），禁 ≥24px；7 级字阶（18/16/14/14/13/12/11px）；Z-Index 用 6 级 `--z-*`（10/25/30/40/50/60）；阴影只用系统 `shadow-card/paper/float/toast/brand-glow/inset-*` 或 Tailwind 尺度，禁字面 `shadow-[...]`；仅动画 `transform`/`opacity`（缓动仅 `--ease-back`，无全局时长 Token）。
5. **间距、断点与反馈**：间距只用 Tailwind 4px 刻度（禁 `p-[13px]` 等非刻度任意值；`6px`/`10px` 仅图标对齐例外），不新增第二套 spacing Token；Web 沿用 Tailwind 默认断点（`md 768` / `lg 1024` / `xl 1280`），桌面最小视窗 `960×640`，窄窗右栏改抽屉 / 浮层、不得挤压主内容；点击后 `150ms` 内须有可见反馈、`300ms` 内完成，并预留占位防布局跳动（见 `DESIGN_SPEC.md` §5.4–§5.5）。
6. **去技术化文案与运营信息隔离**：UI 禁用“录入 / 清洗 / 交付物 / 物化 / 落库 / 强制重跑 / 解析 / 元数据 / 沙盒 / 驾驶舱 / 只读冻结 / 陈旧版本 / 源码 (JSON)”，且不得展示项目运营、定价换算策略、存量迁移、内部风控与后台人工操作备注；对照表见 `DESIGN_SPEC.md` §7。
7. **三方库边界**：`sonner` 仅作全局 Toast（容器统一 `components/ui/v3/sonner.tsx`）；`cmdk` / `embla-carousel-react` / `@floating-ui/react` 只经 `components/ui/v3/` 对应封装使用（`command` / `carousel` / `InstantTooltip`），不另引同类库。新增 UI / 动效依赖前先查 [前端架构与协同编辑器规范.md §4](../specs/前端架构与协同编辑器规范.md) 的候选与不引入清单。
8. **特殊场景白名单与色板口径**：仅三类独立场景（独立展示与品牌资产 / 独立介质与渲染域 / 隔离预览路由）可经 `audit-desktop-style.mjs` 集中白名单使用自定义样式（详见 `DESIGN_SPEC.md` §4.5，禁组件内注释静默豁免）；工作台内特例仍须走 `:root` 固定场景 Token 或 `design-palette.ts`，且底线（品牌母版/去技术化文案/对比度、禁偏蓝 Slate、品牌金 ≤ 5%、圆角 ≤ 20px、仅动 `transform`/`opacity`）对白名单同样生效。工作台允许深底 `text-white` 与半透明叠层（`bg-white/xx`、`border-white/xx`、`hover:bg-black/5`），禁裸 `bg-white` / `text-black`。
9. **参考稿边界**：`docs/06-设计/` 下文档仅为调研、参考与设计稿，不作为规范依据；非用户主动要求，不得直接使用其中设计。界面落地一律以 `DESIGN_SPEC.md`、本规则与代码侧 Token 为准。
