---
trigger: model_decision
description: 前端 UI 视觉设计、Design Token、圆角动效与用户界面去技术化命名空间规范。
globs: "frontend-v2/src/components/**/*, frontend-v2/src/app/**/*, frontend-v2/src/**/*.css, admin-frontend/src/**/*, sdks/tilo-content-kit/src/**/*"
---

# 前端 UI 设计规范（规则触发指针）

> **唯一完整规范 SSOT**：根目录 [`DESIGN_SPEC.md`](../../DESIGN_SPEC.md)。本文件仅保留硬性底线速查，供 AI 编辑器按 `globs` 触发（子仓与编辑器镜像均由 `infra-rules-skills-sync` 生成，禁止手工单改）。

## 核心红线速查

1. **品牌标志 SSOT**：唯一母版 `/tilo_logo_512.png`（纯金田螺壳 `#FECB0E`），经 `<BrandLogo />` 渲染；禁用“螺旋天平”误述、拼装 SVG 与拟人化修改 Logo。
2. **黄色克制（≤ 5%）**：中性基底占主体；常规主操作用中性深灰 `#1F2937` / `#111827`（暗色 `#F3F4F6` / `#27272E`）；品牌金 `--v3-yellow: #F5B92F` 禁止大面积铺底、整行染色、刺眼高亮选态或连续多个黄按钮，仅作 Logo、2px 细指示条与极微点睛。
3. **三端边界**：`frontend-v2` 用 `--v3-*`（亮 `#F1F5F9` / 暗 `#17171A`）与 `--desktop-*`（亮 `#F3F3F3`/`#FCFCFC` / 暗 `#101010`/`#161616` + `#EAEAEA`/`#262626`），禁偏蓝 Slate（`#0F172A`/`#1E293B`/`#334155`）与硬编码 Hex；`admin-frontend` 为 Ant Design Pro 紧凑后台（`colorPrimary: '#1F2937'`、`AlibabaSans`、Card 6px）；`sdks/tilo-content-kit` 用 `.tk-*` 独立隔离。
4. **圆角、字阶与动效**：圆角硬上限 `rounded-2xl`（`20px`，以 `variables.css` 为准），禁 ≥24px；7 级字阶（18/16/14/14/13/12/11px）；Z-Index 用 6 级 `--z-*`（10/25/30/40/50/60）；仅动画 `transform`/`opacity`（缓动仅 `--ease-back`，无全局时长 Token）。
5. **去技术化文案**：UI 禁用“录入 / 清洗 / 交付物 / 物化 / 落库 / 强制重跑 / 解析 / 元数据 / 沙盒 / 驾驶舱 / 只读冻结 / 陈旧版本 / 源码 (JSON)”，对照表见 `DESIGN_SPEC.md` §7。
