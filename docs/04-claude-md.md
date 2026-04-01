# CLAUDE.md 项目记忆

CLAUDE.md 是 Claude Code 的"项目记忆"机制。它让模型在每次新会话中都能快速了解项目的规则、架构和团队约定，而不需要每次从头探索。

---

## 作用

CLAUDE.md 的内容会在每次会话启动时自动加载到系统提示词的 `system-reminder` 部分。它的作用类似于：
- 给新同事的项目入职文档
- `.editorconfig` 但面向 AI
- 项目级的 System Prompt 扩展

关键区别：CLAUDE.md 的内容**对模型可见，对 API 调用者透明**。它不是秘密指令，而是公开的项目约定。

---

## 位置与优先级

Claude Code 在三个层级寻找 CLAUDE.md，内容会**合并**后注入：

```
层级 1（全局）: ~/.claude/CLAUDE.md
  → 适用于所有项目的个人偏好
  → 如：偏好中文回复、commit message 风格

层级 2（项目）: /project-root/CLAUDE.md
  → 项目级规则，团队共享
  → 应该提交到 Git 仓库

层级 3（目录）: /project-root/src/CLAUDE.md
  → 子目录特定规则
  → 如 /tests/CLAUDE.md 定义测试规范
```

加载顺序：全局 → 项目根 → 当前目录的各级父目录

如果同一规则在多个层级出现冲突，**更具体的层级优先**（目录级 > 项目级 > 全局）。

---

## 应该写什么

### 1. 项目技术栈与构建命令

```markdown
# 技术栈
- 前端: React 18 + TypeScript + Vite
- 后端: FastAPI + SQLAlchemy + PostgreSQL
- 测试: pytest (后端), vitest (前端)

# 常用命令
- 启动开发服务器: `make dev`
- 运行全部测试: `make test`
- 只跑后端测试: `cd backend && pytest -x`
- 数据库迁移: `alembic upgrade head`
```

### 2. 架构约定

```markdown
# 架构规则
- API 路由放在 backend/routes/ 下，每个资源一个文件
- 数据库模型放在 backend/models/ 下
- 所有 API 响应使用 backend/schemas/ 中的 Pydantic model
- 前端组件使用函数式组件 + hooks，不用 class 组件
```

### 3. 代码风格与禁区

```markdown
# 代码风格
- Python 使用 black 格式化，行宽 88
- TypeScript 使用 prettier，单引号
- 所有公开函数必须有 docstring/JSDoc

# 禁区 - 不要修改
- backend/core/auth.py — 认证核心逻辑，修改需审批
- docker-compose.prod.yml — 生产配置，不要动
- .github/workflows/ — CI 配置已稳定
```

### 4. 团队习惯

```markdown
# Git 规范
- commit message 格式: type(scope): description
- type: feat / fix / docs / refactor / test / chore
- 分支命名: feature/xxx, fix/xxx, chore/xxx

# PR 规范
- 标题不超过 70 字符
- 必须包含 ## Test Plan 段落
- 至少一个 reviewer approve 后才能合并
```

---

## 不应该写什么

| 不要写 | 原因 |
|--------|------|
| 密码、API Key、Token | 会被提交到 Git，有安全风险 |
| 超过 500 行的长文 | 占用宝贵的上下文窗口，降低效率 |
| 过于宽泛的指令（如"写好代码"） | 没有可操作性，不如不写 |
| 频繁变化的信息（如当前 sprint 目标） | 每次改动都需要提交，不如口头说 |
| 与 .editorconfig / .prettierrc 重复的格式规则 | 工具已经会读取这些配置文件 |

---

## 真实 CLAUDE.md 示例

一个中型 Python 项目的完整 CLAUDE.md：

```markdown
# Project: DataPipeline

## Quick Start
- Install: `pip install -e ".[dev]"`
- Test: `pytest -x --timeout=30`
- Lint: `ruff check . && mypy src/`
- Format: `ruff format .`

## Architecture
- src/pipeline/ — 核心管道引擎，纯 Python，无副作用
- src/connectors/ — 数据源连接器（Postgres, S3, Kafka）
- src/api/ — FastAPI HTTP 接口
- src/cli/ — Click CLI 入口
- tests/ — 镜像 src/ 目录结构

## Rules
- 所有 connector 必须实现 BaseConnector 接口
- pipeline 核心模块禁止 import connectors（依赖反转）
- 新增 connector 必须同时添加集成测试
- 日志统一使用 structlog，不要用 print 或 logging

## Do Not Touch
- src/pipeline/scheduler.py — 正在被 @alice 重构，有未合并的分支
- migrations/ — 数据库迁移只通过 alembic 命令生成，不要手写

## Preferences
- 倾向用 pathlib 而非 os.path
- 异步代码用 asyncio，不用 threading
- 测试用 pytest fixture，不用 setup/teardown 方法
```

---

## 有/无 CLAUDE.md 的效果对比

### 场景：要求 Claude Code "给 UserService 加一个缓存层"

**无 CLAUDE.md：**
```
模型行为:
1. Grep 搜索 "UserService" → 找到文件
2. 读取文件 → 看到代码
3. 猜测使用 functools.lru_cache 或 redis
4. 可能选了和项目风格不符的缓存方案
5. 写出的代码格式可能与项目不一致
6. 不知道项目有 src/core/cache.py 缓存工具类
7. 不知道运行 pytest 的正确命令
8. 提交 commit 时格式可能不符合团队规范

结果: 代码能跑，但需要人工调整风格、替换缓存方案、修改 commit message
```

**有 CLAUDE.md：**
```
CLAUDE.md 中写了:
- "缓存统一使用 src/core/cache.py 中的 CacheManager"
- "测试: pytest -x --timeout=30"
- "commit: type(scope): description"

模型行为:
1. 读取 CLAUDE.md → 知道用 CacheManager
2. 先读 src/core/cache.py 理解接口
3. 用项目自己的缓存工具实现
4. 代码风格一致
5. 用正确的命令跑测试
6. commit message 格式正确

结果: 代码直接可合并，几乎不需要人工修改
```

**核心差异：CLAUDE.md 把"项目隐性知识"变成了"模型可读的显性规则"。**

---

## 维护建议

1. **随项目演进更新** - 架构变了就更新 CLAUDE.md，像维护 README 一样
2. **保持精炼** - 控制在 100-300 行，每行都要有信息量
3. **提交到 Git** - 项目级 CLAUDE.md 应该版本控制，团队共享
4. **用具体规则而非泛泛描述** - "用 structlog" 好过 "用合适的日志库"
5. **标记禁区** - 明确告诉模型哪些文件不要碰，比事后 revert 好

---

*相关笔记：[00 - 目录与导航](./00-index.md) | [01 - 系统提示词架构](./01-system-prompt.md) | [02 - 工具系统设计](./02-tool-system.md) | [03 - Agent Loop 循环机制](./03-agent-loop.md)*
