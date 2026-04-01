# 12 - 子代理与并行执行

## Agent 工具概述

Claude Code 的 **Agent 工具**允许主 Agent 派生子代理（sub-agent）来并行处理任务。这是 Claude Code 处理复杂多步骤任务的核心机制——把大问题拆成小问题，分给多个子 Agent 同时执行。

## Agent 工具的参数

```jsonc
{
  "name": "Agent",
  "parameters": {
    "prompt": "string",          // 给子代理的具体指令
    "description": "string",     // 人类可读的任务描述
    "subagent_type": "string",   // 子代理类型
    "run_in_background": true,   // 是否后台运行
    "isolation": "string"        // 隔离模式
  }
}
```

### 参数详解

| 参数 | 必填 | 说明 |
|---|---|---|
| `prompt` | 是 | 子代理要执行的具体任务描述 |
| `description` | 否 | 任务摘要，用于主 Agent 追踪 |
| `subagent_type` | 否 | 指定子代理类型，影响可用工具集 |
| `run_in_background` | 否 | `true` 时异步执行，不阻塞主 Agent |
| `isolation` | 否 | 隔离策略，如 `"worktree"` |

## 子代理类型

Claude Code 提供多种预定义的子代理类型，每种拥有不同的工具集和行为特征：

### general-purpose（通用型）

默认类型。拥有完整的工具集（Bash、Read、Write、Edit、Grep、Glob 等），适合大多数任务。

### Explore（探索型）

专注于代码阅读和搜索，**不具备写入能力**。适合：
- 调研代码库架构
- 查找特定实现
- 理解依赖关系

### Plan（规划型）

用于分析和规划，输出计划但不执行修改。适合：
- 任务分解
- 方案设计
- 风险评估

### test-engineer（测试工程师）

专注于编写和运行测试，适合：
- 生成单元测试
- 运行测试套件并分析失败
- 补充测试覆盖率

### code-reader-agent（代码阅读器）

轻量级只读 Agent，工具集精简到只有 Read、Grep、Glob，适合快速查阅代码片段。

## 并行执行策略

并行执行是 Claude Code 效率的关键。当多个任务之间**没有依赖关系**时，应当同时发起多个 Agent 调用。

### 模式 1：多文件并行分析

```
主 Agent 判断需要分析 3 个模块
  ├─ Agent(prompt="分析 auth 模块", run_in_background=true)
  ├─ Agent(prompt="分析 payment 模块", run_in_background=true)
  └─ Agent(prompt="分析 notification 模块", run_in_background=true)
主 Agent 汇总三个子代理的结果
```

### 模式 2：探索 + 执行分离

```
Phase 1（并行探索）:
  ├─ Agent(subagent_type="Explore", prompt="找到所有 API 端点")
  └─ Agent(subagent_type="Explore", prompt="找到所有数据库 schema")

Phase 2（串行执行）:
  └─ Agent(prompt="基于探索结果重构 API 层")
```

### 模式 3：测试驱动并行

```
  ├─ Agent(subagent_type="test-engineer", prompt="为 UserService 写测试")
  └─ Agent(prompt="重构 UserService 实现")
两个 Agent 完成后，主 Agent 运行测试验证
```

## Worktree 隔离模式

当子代理需要修改文件且可能与主 Agent 冲突时，使用 **worktree 隔离**：

```jsonc
{
  "prompt": "在独立分支上重构 auth 模块",
  "isolation": "worktree"
}
```

Worktree 模式会：
1. 在 `.claude/worktrees/` 下创建新的 Git worktree
2. 基于当前 HEAD 创建新分支
3. 子代理在隔离的文件系统副本中工作
4. 完成后，主 Agent 可以合并或丢弃修改

这避免了多个 Agent 同时修改同一文件造成的冲突。

进入和退出 worktree 通过专用工具完成：
- **EnterWorktree** — 创建并切换到新 worktree
- **ExitWorktree** — 退出 worktree，选择保留（keep）或删除（remove）

## 主 Agent 与子 Agent 的通信

### 任务分发

主 Agent 通过 `prompt` 参数向子 Agent 传达任务。Prompt 应当：
- 明确具体，包含足够上下文
- 说明期望的输出格式
- 指出相关文件路径

### 结果回收

- **同步模式**（`run_in_background=false`）：主 Agent 等待子 Agent 完成，直接获取结果。
- **异步模式**（`run_in_background=true`）：主 Agent 继续工作，子 Agent 完成后通过 **SendMessage** 通知主 Agent。

### SendMessage 机制

后台子代理完成后，使用 SendMessage 将结果发送回主 Agent：

```
子 Agent 完成任务
  → SendMessage(recipient="主Agent", content="分析完成，发现 3 个问题：...")
主 Agent 收到消息后整合结果
```

## 实践建议

1. **优先并行**：独立任务总是并行发起，显著缩短总执行时间
2. **选对类型**：只读任务用 Explore/code-reader-agent，减少误操作风险
3. **善用 worktree**：多 Agent 修改文件时务必隔离
4. **控制粒度**：子 Agent 任务不宜过大，单个聚焦的任务效果最好
5. **明确 prompt**：子 Agent 没有主 Agent 的完整上下文，prompt 必须自包含

---

*相关笔记：[10 - Hooks 钩子系统](./10-hooks-system.md) | [13 - 搭建自己的 Agent 指南](./13-build-your-agent.md) | [14 - 设计模式与最佳实践速查](./14-design-patterns.md)*
