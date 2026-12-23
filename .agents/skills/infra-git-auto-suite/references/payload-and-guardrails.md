# infra-git-auto-suite 按需参考

> 入口见 [../SKILL.md](../SKILL.md)。默认不读取本文件；仅在载荷/分桶不清、冲突、推送失败或子模块特例时查对应小节。

## 1. 领域与分桶

| 领域 | 路径示例 | 建议类型 | 最小定向验证示例 |
|---|---|---|---|
| DB | `backend/{models,alembic,repositories}/`、`sqls/` | `feat(db)`/`fix(db)` | 改动文件 `ruff`、迁移/模型相关定向单测 |
| 后端 | `tilo-backend-app/backend/{routers,services,schemas}/`、`tilo-core-engine/agents/` | `feat(backend)`/`fix(api)` | 改动文件 `ruff`/`mypy`，相关测试文件 `pytest` |
| 用户端 | `frontend-v2/src/`、`frontend-v2/openapi.json` | `feat(frontend)`/`fix(frontend)` | 改动文件定向 ESLint、相关 `vitest run <test>`、`pnpm typecheck` |
| 管理后台 | `admin-frontend/src/`、`admin-frontend/config/oneapi.json` | `feat(admin)`/`fix(admin)` | 改动文件定向 lint/typecheck、相关测试 |
| 文档 | `docs/`、`<subrepo>/docs/00-待办/`、`*.md` | `docs:` | 通常 `[]`；按需检查本次改动链接/敏感信息 |
| 基建/技能 | `.agents/`、`scripts/`、`dev-ops/`、`.github/` | `chore(infra)`/`feat(skill)` | 本次改动脚本的定向自测/语法检查 |

- 上述为定向增量示例，不是默认全量命令清单；命令是否执行服从全局审查规则与已有证据。
- 同一领域内按职责拆桶；跨领域禁止混排。依赖顺序：DB → 后端 → 用户端 → 管理后台 → 文档 → 基建/规则。
- 配套单测与模块同桶；前端测试不得塞入后端桶；`docs/` 与业务代码、`.agents/` 与业务代码均分桶。

## 2. 最小载荷样例（按需查字段时使用）

```json
{
  "buckets": [
    {
      "files": ["tilo-backend-app/backend/services/user.py", "tilo-backend-app/backend/tests/test_user.py"],
      "verify_cmds": ["ruff check --no-cache tilo-backend-app/backend/services/user.py tilo-backend-app/backend/tests/test_user.py"],
      "commit_message": "feat(backend): 实现用户统计服务 --story=1145169333001000108 --user=飞箭"
    },
    {
      "files": ["docs/08-跨仓协同/interface-changelog.md"],
      "verify_cmds": [],
      "commit_message": "docs: 追加用户统计接口变更记录 --story=1145169333001000108 --user=飞箭"
    }
  ],
  "push": false
}
```

## 3. 字段与执行器

| 字段 | 必填/默认 | 说明 |
|---|---|---|
| `buckets[].files`、`commit_message` | 是 | 同桶文件清单；Conventional Commits 中文信息，5~150 字符 |
| `buckets[].verify_cmds` | 否/`[]` | 最小定向增量验证；按顺序执行，任一失败只回滚该桶暂存；可传 `{cmd, cache: true}` 复用本轮同一命令结果 |
| `buckets[].allow_mixed` | 否/`false` | 仅极特殊情况豁免跨领域检查 |
| `push`、`push_to_protected` | 否/`false` | 仅授权后推送；受保护分支需显式授权 |
| `sync_before_commit` | 否/`true` | 默认一次 fetch + 按需 rebase/autostash；纯本地快速提交可显式传 `false` |
| `tapd_check` | 否/`true` | 复用 `cnb-pr-check` 前置校验；技能缺失时跳过 |

- 执行器命令行：`--input <path|json>`、`--preflight`、`--repo <dir>`、`--report <path>`。
- `--preflight` 只做文件系统探测，不启动 Python/pytest 子进程。
- 默认不跑全量验证；复用本轮已通过的同一命令，仅在改动、冲突或证据缺失时补跑受影响项。
- 跨领域、TAPD、普通 push 与失败回滚均由执行器/技能门禁保障，禁止为“确认”重复整套检查。

## 4. 冲突、推送与子模块

- 分叉时先看执行器错误/报告；仅在需要定位时运行 `git diff --diff-filter=U`、定向 `git rev-list --left-right --count` 或 `git ls-remote`。
- 冲突采用语义合并并保留双方新增/修改；禁用 `-X ours|theirs`、`git checkout --ours|--theirs`、`--force`/`--force-with-lease`。
- 合并后只重跑受影响桶的 `verify_cmds`；存疑项记录路径、双方摘要、疑点、候选方案，保留原状并统一咨询用户。
- 子模块先在子仓内用 `--repo <submodule>` 提交并（获授权时）推送，再回主仓单独建 `chore(submodule): ...` 桶更新 gitlink；指针桶排在主仓各桶之后。
- 推送前仅核对受影响仓的 push URL/远端状态；禁止 `--force`。输出结果时列明双远端状态。

## 5. 完成后汇报

逐桶列 Commit SHA、提交信息、验证结果；列推送结果（含双远端）、跳过/存疑项与待确认事项。通过项一行收口，不展开重复日志。
