---
name: infra-git-auto-suite
description: Git 自动化套件（提交→PR 全流程） / Git Automation Suite (commit→PR pipeline)。通过单条指令完成从代码变更分析、智能分组分桶、独立验证到原子提交的全过程。默认强制分组提交（分桶提交）、独立门禁验证、TAPD 关联前置校验、严禁跨领域大杂烩提交。适用场景：保持提交历史清晰可追溯、原子化代码审查、按架构领域智能拆分提交、多端协同高质量交付。关键词：Git自动化/Git提交/分组提交/分桶提交/PR创建/代码审查/选择性提交/智能分类/原子提交/git auto/commit automation/PR/git add/git commit/code review automation/smart commit。
---

# Git 自动化套件 (git-auto-suite)

AI 自主负责：**分析变更 → 分桶 → 定向验证 → 标准提交 → 原子执行**。`execute.py` 负责 Git 执行、TAPD 校验、远端同步与跨领域防呆。
正文即默认执行路径。默认不读取 [references/payload-and-guardrails.md](references/payload-and-guardrails.md) 与 [input.schema.json](input.schema.json)；仅当载荷字段不清、冲突/推送失败或子模块特例时按需查对应小节。

## 核心原则（强制）
### 0. 用户 Review 门禁
- **按需触发**：仅在用户明确要求提交/创建 PR 或显式调用本技能时执行，严禁常规开发结束时自动提交。
- **先呈现方案**：逐桶说明桶编号、Commit Message、划分依据、文件清单（含新增/删除）与验证方式。用户已明确授权「提交并推送」时，说明后可直接继续。
- **确定性优先、存疑后置**：先执行能明确判断且门禁通过的桶，存疑项汇总后在流程末尾统一咨询，不中途零散打断、不自行取舍。
### 0.1 远端同步与多仓顺序
- `sync_before_commit` 默认 `true`：由 `execute.py` 一次完成 fetch 与按需 rebase/autostash；纯本地快速提交可显式传 `false`，不手工重复 fetch/pull。
- 多仓顺序：**子仓先行**（拉取 → 验证 → 分桶提交 → 推送），再回主仓分桶提交，最后一个桶原子更新子模块指针，确保子模块新 HEAD 先于主仓 gitlink 落地。
### 0.2 TAPD 关联
- 每个业务桶的 `commit_message` 必须带 `--story=<19位> --user=<TAPD昵称>`（缺陷 `--bug=`、任务 `--task=`）；`--user` 取 `.env` 的 `TAPD_ACTOR`，不是本地账号。
- `execute.py` 一次性执行关联校验，豁免 `chore(submodule|deps|release)`、`Merge`、`Revert`；`tapd_check: false` 可临时关闭，技能缺失时自动跳过。
- 不手工重复运行 TAPD 校验；仅校验失败或 PR 门禁时补跑定向检查。
- 小改动挂「日常小修」需求 `1145169333001000108`。
### 1. 分桶与验证
- 多领域、多模块、多职责变更必须拆成相互独立的桶，依次验证与提交；仅当全部变更本就局限于单一领域/职责时才形成单桶。
- 功能不完整、有已知缺口或含调试代码的文件留在原地，不进桶。
- `verify_cmds` 只放**本次改动的最小定向增量验证**（受影响文件的 lint/mypy/单测）。同一命令本轮已通过可复用；跨桶缓存需在载荷写 `{cmd, cache: true}`。无代码或纯文档桶通常为 `[]`，仅按需做定向链接/敏感检查。
- 不默认跑全量 `lint`/`test`/`typecheck`。全局审查门禁仍按 `code-review-standards` 在审查阶段执行；提交阶段复用已有证据，仅在改动、冲突或证据缺失时补跑受影响项。
### 2. 跨领域混合禁令（红线）

| 禁令 | 正确做法 |
|---|---|
| 前后端混排 🚫 | 拆为 `backend` 桶与 `frontend` 桶 |
| `frontend-v2` 与 `admin-frontend` 混排 🚫 | 分别独立成桶 |
| 业务代码与 `docs/` 混排 🚫 | 业务提 `feat/fix`，文档独立提 `docs` |
| Alembic/模型与前端 UI 混排 🚫 | 数据库层先行，前端后行 |
| 重构/格式化与新功能混排 🚫 | `style`/`refactor` 单独先提 |
| `.agents/` 规则技能与业务代码混排 🚫 | 独立提 `chore(agent)` 或 `feat(skill)` |

依赖顺序：DB → 后端 → 用户端 → 管理后台 → 文档/基建。
## 精简流程

```bash
# 1. 一次查看变更（不重复扫描）
git status --porcelain && git diff --stat
# 2. 仅当 Python/venv/pytest 路径未知或命令失败时才预检
python3 .agents/skills/infra-git-auto-suite/execute.py --preflight
# 3. 写入定向小桶载荷并一次性执行
python3 .agents/skills/infra-git-auto-suite/execute.py --input /tmp/git_commit_plan.json
```

载荷最小结构：`{"buckets":[{"files":[...],"verify_cmds":[...],"commit_message":"..."}],"push":false}`。`verify_cmds` 可为空，任一失败只回滚该桶暂存。

- 默认 `push: false`；向 `main`/`master`/`develop` 推送须同时 `push: true` 与 `push_to_protected: true`（等同记录用户明确授权）。
- 只执行普通 `git push`，严禁 `--force`。需确认双远端时只对受影响仓定向 `git ls-remote`；不重复全量 fetch。
- 某桶验证失败只回滚该桶暂存，不影响已提交桶。
- 冲突默认**语义合并、保留双方改动**，禁用 `-X ours|theirs` 与强推；合并后只重跑受影响桶的最小验证。
## 完成后汇报

逐桶给出 Commit SHA、提交信息与验证结果；列出推送结果（含双远端）、跳过/存疑项与待确认事项。通过项不展开，只保留一行结论。
## 相关技能与规则

- `git-commit-message`（中文规范、双远端）、`global-standards`、`cnb-pr-check`（TAPD 门禁）、`code-review`（SSLM 审查）、`testing-standards`（解释器与定向单测）。
