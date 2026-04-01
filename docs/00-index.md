# Claude Code 架构解析 - 目录与导航

## 笔记索引

| 编号 | 主题 | 核心关注点 |
|------|------|-----------|
| [00 - 目录与导航](./00-index.md) | 本文件 | 全局索引与概念速查 |
| [01 - 系统提示词架构](./01-system-prompt.md) | System Prompt 六大模块 | 身份定义、工具清单、行为规范、安全红线、输出风格、记忆指令 |
| [02 - 工具系统设计](./02-tool-system.md) | 工具 JSON Schema 与完整清单 | 每个工具的定义结构、关键约束、隐式优先级规则 |
| [03 - Agent Loop 循环机制](./03-agent-loop.md) | 核心运行循环 | tool_use 驱动的 while 循环、多轮示例、并行调用 |
| [04 - CLAUDE.md 项目记忆](./04-claude-md.md) | 项目级持久记忆 | 位置优先级、最佳实践、有无对比 |
| [05 - Memory 持久记忆系统](./05-memory-system.md) | auto memory 机制 | 四种记忆类型、存储格式、读写时机 |
| [06 - 上下文管理与压缩](./06-context-management.md) | 上下文窗口管理 | 自动压缩、system-reminder、工具结果清理 |
| [07 - 权限与安全模型](./07-permission-security.md) | 分层权限控制 | 三种执行模式、Git 安全协议、敏感文件保护 |
| [08 - 沙箱与执行安全](./08-sandbox-security.md) | 执行层安全约束 | Bash 沙箱、超时控制、文件写入保护 |
| [09 - Skills 技能系统](./09-skills-system.md) | 可插拔扩展机制 | SKILL.md 定义、内置技能、自定义技能 |
| [10 - Hooks 钩子系统](./10-hooks-system.md) | 生命周期拦截机制 | PreToolUse/PostToolUse、settings.json 配置 |
| [11 - MCP 协议集成](./11-mcp-integration.md) | 外部工具服务器集成 | MCP 协议、命名规范、配置方法 |
| [12 - 子代理与并行执行](./12-sub-agents.md) | 多代理协作 | Agent 工具、子代理类型、并行策略、Worktree 隔离 |
| [13 - 搭建自己的 Agent 指南](./13-build-your-agent.md) | 构建自定义 Agent | Agent 公式、Python SDK 实现、渐进路径 |
| [14 - 设计模式与最佳实践速查](./14-design-patterns.md) | 架构模式总结 | 7 个核心设计模式速查 |

---

## 待扩展主题

以下主题可在后续笔记中深入展开：

- **Memory 系统** - `~/.claude/CLAUDE.md` 全局记忆 vs 项目级 vs 目录级，三层记忆合并机制
- **上下文管理** - 1M token 窗口的利用策略，自动摘要与上下文压缩
- **权限模型** - `allowedTools` / `blockedTools` 配置，权限提示的触发条件
- **沙箱安全** - macOS Seatbelt sandbox、Linux Docker sandbox、网络隔离策略
- **Skills 系统** - `/commit`、`/review-pr` 等斜杠命令的加载与执行机制
- **Hooks 机制** - `PreToolUse` / `PostToolUse` / `Notification` 等生命周期钩子
- **MCP (Model Context Protocol)** - 外部工具服务器的集成协议与配置
- **子代理 (Sub-agent)** - `Agent` 工具与 `TaskCreate` 的多代理协作模式
- **搭建 Agent 指南** - 基于 Claude Code SDK 构建自定义 Agent 的实践
- **设计模式速查** - Claude Code 中反复出现的架构模式总结

---

## 关键概念速查表

| 概念 | 一句话解释 |
|------|-----------|
| **Agent Loop** | `while stop_reason == "tool_use"` 的核心循环，模型自主决定调用工具直到任务完成 |
| **System Prompt** | 注入给模型的指令集，定义身份、能力边界、行为规范，用户不可见 |
| **Tool (工具)** | 以 JSON Schema 定义的函数，模型通过结构化输出调用，由宿主程序执行 |
| **CLAUDE.md** | 项目根目录的记忆文件，每次会话自动加载，提供项目上下文 |
| **MCP** | Model Context Protocol，允许外部进程向 Claude Code 注册自定义工具 |
| **Skills** | 斜杠命令触发的预定义工作流，如 `/commit` 自动完成 git 提交 |
| **Hooks** | 生命周期钩子，在工具调用前后执行自定义脚本 |
| **Sandbox** | 沙箱隔离机制，限制文件系统访问和网络请求，防止意外破坏 |
| **stop_reason** | API 返回字段，`tool_use` 表示模型想调用工具，`end_turn` 表示对话结束 |
| **NEVER 规则** | System Prompt 中的硬性禁令，如"绝不跳过 git hooks"、"绝不 force push main" |
| **allowedTools** | 权限配置，白名单模式指定模型可以使用的工具集合 |
| **Sub-agent** | 通过 Agent/TaskCreate 工具派生的子任务代理，拥有独立上下文 |

---

## 阅读建议

1. 先读 [01 - 系统提示词架构](./01-system-prompt.md)，理解 Claude Code 的"大脑如何被初始化"
2. 再读 [02 - 工具系统设计](./02-tool-system.md)，理解"它能做什么"
3. 然后 [03 - Agent Loop 循环机制](./03-agent-loop.md)，理解"它如何自主行动"
4. 最后 [04 - CLAUDE.md 项目记忆](./04-claude-md.md)，理解"如何让它记住你的项目"

*相关笔记：[系统提示词架构](./01-system-prompt.md) | [工具系统设计](./02-tool-system.md) | [Agent Loop 循环机制](./03-agent-loop.md) | [CLAUDE.md 项目记忆](./04-claude-md.md)*
