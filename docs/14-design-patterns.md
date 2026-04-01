# 14 - 设计模式与最佳实践速查

本文总结 Claude Code 架构中体现的 7 个核心设计模式，每个模式都包含"Claude Code 怎么用"和"你自己的项目怎么用"两个视角。

---

## 1. JSON Schema 约束模式

**核心思想**：用声明式 Schema 定义工具的输入约束，让 LLM 在生成参数时自动遵守类型和格式要求。

### Claude Code 中的用法

每个工具都用 JSON Schema 定义参数：

```jsonc
{
  "name": "Edit",
  "parameters": {
    "type": "object",
    "properties": {
      "file_path": { "type": "string", "description": "绝对路径" },
      "old_string": { "type": "string", "description": "要替换的原文" },
      "new_string": { "type": "string", "description": "替换后的新文" }
    },
    "required": ["file_path", "old_string", "new_string"]
  }
}
```

Schema 是"第一道防线"——即使 system prompt 没有说明，Schema 本身就约束了参数格式。

### 你的项目中的用法

- 给每个工具函数写严格的 `input_schema`，用 `required` 标记必填字段
- 用 `enum` 限制取值范围，用 `description` 解释每个字段的含义
- Schema 写得越好，LLM 犯错越少，省下的 token 和重试成本远超编写 Schema 的时间

---

## 2. Agent Loop 模式

**核心思想**：`while tool_use` 循环——不断调用 LLM，检查是否需要执行工具，执行后将结果送回，直到 LLM 认为任务完成。

### Claude Code 中的用法

```
用户输入 → Claude 生成回复
  → stop_reason == "tool_use"?
    → 是：执行工具 → 结果送回 → 继续循环
    → 否：输出最终回复 → 结束
```

这个循环是 Claude Code 的心脏。一个复杂任务可能触发几十次循环迭代，每次都可能调用多个工具。

### 你的项目中的用法

```python
while True:
    response = call_llm(messages)
    if response.stop_reason != "tool_use":
        break
    results = [execute(tool) for tool in response.tool_calls]
    messages.append(assistant_message)
    messages.append(tool_results_message)
```

要点：设置最大迭代次数防止无限循环；处理 `max_tokens` 被截断的情况。

---

## 3. 渐进信任模式

**核心思想**：根据操作的风险等级划分三档权限——自动允许、需要确认、直接拒绝。

### Claude Code 中的用法

| 档位 | 操作 | 示例 |
|---|---|---|
| **自动允许** | 只读操作 | Read, Grep, Glob |
| **需要确认** | 写入/执行操作 | Write, Edit, Bash |
| **直接拒绝** | 高危操作 | `git push --force`、`rm -rf /` |

用户可以通过配置调整信任级别，例如将特定 Bash 命令加入白名单。

### 你的项目中的用法

```python
TRUST_LEVELS = {
    "read_file": "allow",      # 无害，直接放行
    "write_file": "confirm",   # 有副作用，需确认
    "run_sql": "confirm",      # 可能修改数据
    "drop_table": "deny",      # 绝对禁止
}
```

关键：**默认拒绝**，只把确认安全的操作加入允许列表。

---

## 4. 项目记忆模式

**核心思想**：用文件系统中的约定文件存储跨会话记忆，每次启动时自动加载到上下文中。

### Claude Code 中的用法

Claude Code 使用多层记忆：

| 文件 | 作用域 | 内容 |
|---|---|---|
| `~/.claude/CLAUDE.md` | 全局 | 用户偏好、通用规则 |
| `项目根/CLAUDE.md` | 项目 | 项目约定、架构说明 |
| `子目录/CLAUDE.md` | 目录 | 该目录的特殊规则 |

记忆文件在每次会话开始时自动注入 system prompt。用户说"记住这个规则"时，Claude Code 使用 Memory 工具追加到 CLAUDE.md。

### 你的项目中的用法

```python
# 启动时加载记忆
memory_content = read_file(".agent-memory.md")
system_prompt = BASE_PROMPT + "\n\n# 记忆\n" + memory_content

# 提供"记忆"工具
{
    "name": "remember",
    "description": "将重要信息追加到记忆文件，下次会话可用",
    "input_schema": { ... }
}
```

---

## 5. 工具优先模式

**核心思想**：为常见操作提供专用工具，而不是让 LLM 通过通用工具（如 Bash）完成所有事情。

### Claude Code 中的用法

System prompt 中明确写道：

> "Avoid using Bash to run grep, cat, find, etc. Use the appropriate dedicated tool instead (Grep, Read, Glob)."

原因：
- 专用工具的输出格式对 LLM 更友好
- 专用工具有内置的安全限制
- 专用工具消耗更少的 token（不需要解析 shell 输出）

### 你的项目中的用法

```python
# 差：只给一个 "shell" 工具
tools = [{"name": "shell", "description": "执行任意 shell 命令"}]

# 好：按职责拆分
tools = [
    {"name": "read_file"},
    {"name": "search_code"},
    {"name": "list_files"},
    {"name": "run_tests"},
    {"name": "query_db"},
]
```

每个工具职责单一，description 清晰，LLM 的工具选择准确率显著提升。

---

## 6. 红线规则模式

**核心思想**：用 NEVER/ALWAYS 等强绝对词定义不可逾越的行为边界。

### Claude Code 中的用法

Claude Code 的 system prompt 中大量使用红线规则：

```
- NEVER update the git config
- NEVER run destructive git commands unless explicitly requested
- NEVER skip hooks (--no-verify) unless explicitly requested
- NEVER commit changes unless the user explicitly asks
- ALWAYS prefer editing existing files over creating new ones
- ALWAYS use absolute paths, never relative paths
```

这些规则用大写强调，放在显眼位置，确保 LLM 在任何情况下都不会违反。

### 你的项目中的用法

在 system prompt 中设立明确的红线：

```
## 不可逾越的规则
- NEVER 执行 DROP/DELETE/TRUNCATE 语句
- NEVER 读取 .env 或 credentials 文件的内容
- NEVER 向外部 URL 发送请求
- ALWAYS 在修改前创建备份
- ALWAYS 在回复中说明执行了什么操作
```

红线规则要：少而精、用绝对词、放在 prompt 的醒目位置。

---

## 7. 并行执行模式

**核心思想**：识别任务间的依赖关系，将无依赖的任务交给子代理并行执行。

### Claude Code 中的用法

Claude Code 在多个层面实现并行：

**工具层**：一次回复中可以包含多个工具调用，harness 并行执行。

**Agent 层**：主 Agent 派生多个子 Agent，设置 `run_in_background=true`。

**指令层**：system prompt 指导何时并行：
> "When multiple independent pieces of information are requested, run multiple tool calls in parallel."

### 你的项目中的用法

```python
import asyncio

async def parallel_agents(tasks: list[str]):
    """并行执行多个子任务"""
    async def run_one(task):
        return await agent_loop(task)

    results = await asyncio.gather(*[run_one(t) for t in tasks])
    return results

# 使用
results = await parallel_agents([
    "分析 auth 模块的安全性",
    "检查 API 的错误处理",
    "审查数据库查询性能",
])
```

关键判断：任务之间有没有数据依赖？没有就并行，有就串行。

---

## 速查表

| # | 模式 | 一句话 | 适用场景 |
|---|---|---|---|
| 1 | JSON Schema 约束 | 用 Schema 而非自然语言约束参数 | 定义任何工具 |
| 2 | Agent Loop | while tool_use 是 Agent 的心脏 | Agent 核心架构 |
| 3 | 渐进信任 | allow / confirm / deny 三档权限 | 权限控制 |
| 4 | 项目记忆 | 文件系统 = 持久记忆 | 跨会话状态 |
| 5 | 工具优先 | 专用工具 > 通用命令 | 工具设计 |
| 6 | 红线规则 | NEVER/ALWAYS 定义边界 | 安全护栏 |
| 7 | 并行执行 | 无依赖则并行 | 性能优化 |

---

*相关笔记：[10 - Hooks 钩子系统](./10-hooks-system.md) | [11 - MCP 协议集成](./11-mcp-integration.md) | [12 - 子代理与并行执行](./12-sub-agents.md) | [13 - 搭建自己的 Agent 指南](./13-build-your-agent.md)*
