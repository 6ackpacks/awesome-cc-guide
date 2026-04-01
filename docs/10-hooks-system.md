# 10 - Hooks 钩子系统

## 什么是 Hooks

Hooks 是 Claude Code 提供的**生命周期拦截机制**，允许用户在工具调用的关键节点插入自定义脚本。Hooks 运行在用户本机而非 LLM 内部，因此具有确定性、零 token 消耗的特点。

与传统的"插件"不同，Hooks 是声明式的——你在 `settings.json` 中写好规则，Claude Code harness 会在合适的时机自动执行。

## 钩子类型

| 钩子 | 触发时机 | 典型场景 |
|---|---|---|
| **PreToolUse** | 工具即将执行**之前** | 拦截危险命令、自动 lint、参数校验 |
| **PostToolUse** | 工具执行完成**之后** | 记录日志、触发通知、自动格式化 |
| **Notification** | Claude Code 发出通知时 | 推送到 Slack / webhook |
| **Stop** | Agent 循环即将结束时 | 自动追加后续指令 |

最常用的是 `PreToolUse` 和 `PostToolUse`，它们构成了"工具调用前后"的完整拦截链。

## 在 settings.json 中配置钩子

Hooks 配置位于项目级或用户级的 `settings.json`：

```jsonc
// .claude/settings.json（项目级）
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write",
        "hook": "eslint --fix $CLAUDE_FILE_PATH",
        "description": "写文件前自动 lint"
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hook": "echo \"$(date): Bash executed\" >> /tmp/claude-audit.log",
        "description": "Bash 执行后记录审计日志"
      }
    ]
  }
}
```

关键字段：

- **matcher**：按工具名匹配。填写工具名称字符串即可（如 `"Write"`、`"Bash"`、`"Edit"`）。
- **hook**：要执行的 shell 命令。可访问环境变量如 `$CLAUDE_FILE_PATH`。
- **description**：可选的人类可读描述。

## Matcher 匹配规则

Matcher 是一个简单的字符串匹配：

| matcher 值 | 匹配的工具 |
|---|---|
| `"Write"` | 仅匹配 Write 工具 |
| `"Bash"` | 仅匹配 Bash 工具 |
| `"Edit"` | 仅匹配 Edit 工具 |
| `"mcp__pencil__batch_design"` | 匹配特定 MCP 工具 |

一个钩子类型下可以配置多条规则，它们按数组顺序依次执行。

## 实战示例

### 示例 1：每次写文件前自动 lint

```jsonc
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write",
        "hook": "npx eslint --fix \"$CLAUDE_FILE_PATH\" 2>/dev/null || true",
        "description": "Write 前自动修复 lint 问题"
      }
    ]
  }
}
```

这确保了 Claude 每次写入的文件都经过 ESLint 格式化，无需在 prompt 中反复提醒。

### 示例 2：每次 Bash 后自动记录日志

```jsonc
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hook": "echo '{\"time\":\"'$(date -Iseconds)'\",\"tool\":\"Bash\",\"exit_code\":\"'$CLAUDE_EXIT_CODE'\"}' >> ~/.claude/audit.jsonl",
        "description": "记录每次 Bash 调用的审计日志"
      }
    ]
  }
}
```

### 示例 3：阻止危险操作

PreToolUse 的 hook 如果返回非零退出码，工具调用会被**阻止**：

```jsonc
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hook": "echo \"$CLAUDE_COMMAND\" | grep -qE 'rm -rf /|DROP TABLE' && exit 1 || exit 0",
        "description": "拦截高危命令"
      }
    ]
  }
}
```

## 与 Skills 的配合

Hooks 和 Skills 是互补的两层扩展：

| 维度 | Hooks | Skills |
|---|---|---|
| 执行者 | 本机 shell（harness） | LLM（Claude） |
| 触发方式 | 自动（基于工具调用） | 手动（`/skillname`）或自动（TRIGGER 匹配） |
| 消耗 token | 否 | 是 |
| 适合做 | 确定性操作（lint、日志、校验） | 复杂推理（代码审查、PRD 编写） |

**最佳组合模式**：用 Hooks 做"卫兵"（guard），用 Skills 做"顾问"（advisor）。例如：

1. PreToolUse Hook 确保每次提交前运行测试
2. Skill `review-pr` 提供深度代码审查

这样既有确定性的质量门禁，又有智能的分析能力。

## 调试技巧

- Hook 的 stdout/stderr 会出现在 Claude Code 的输出中，方便调试。
- 建议先用 `echo` 打印环境变量确认值是否正确，再写真正的逻辑。
- 项目级配置（`.claude/settings.json`）优先于用户级配置（`~/.claude/settings.json`）。

---

*相关笔记：[11 - MCP 协议集成](./11-mcp-integration.md) | [12 - 子代理与并行执行](./12-sub-agents.md) | [14 - 设计模式与最佳实践速查](./14-design-patterns.md)*
