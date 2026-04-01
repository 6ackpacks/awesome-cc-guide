# 11 - MCP 协议集成

## MCP 是什么

**Model Context Protocol（MCP）** 是 Anthropic 推出的开放标准协议，用于将外部工具服务器连接到 AI 系统。你可以把 MCP 理解为"AI 的 USB 接口"——只要工具服务器实现了 MCP 协议，Claude Code 就能即插即用地调用它。

核心思路：

```
Claude Code  <──MCP 协议──>  MCP Server  <──>  外部服务（数据库、API、文件系统…）
```

MCP Server 是一个独立进程，通过 stdio 或 HTTP 与 Claude Code 通信。每个 Server 可以暴露多个工具（tools）。

## Claude Code 如何连接 MCP Server

在项目配置或用户配置中声明 MCP Server：

```jsonc
// .claude/settings.json
{
  "mcpServers": {
    "obsidian": {
      "command": "npx",
      "args": ["-y", "obsidian-mcp-server", "--vault", "/path/to/vault"],
      "env": {}
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://localhost:5432/mydb"
      }
    }
  }
}
```

启动后，Claude Code 会自动发现 MCP Server 暴露的所有工具，并将它们注册为可用工具。

## MCP 工具的命名规范

MCP 工具在 Claude Code 中遵循严格的三段式命名：

```
mcp__<serverName>__<toolName>
```

| 完整工具名 | Server | Tool |
|---|---|---|
| `mcp__obsidian__search_notes` | obsidian | search_notes |
| `mcp__pencil__batch_design` | pencil | batch_design |
| `mcp__pencil__get_screenshot` | pencil | get_screenshot |
| `mcp__postgres__query` | postgres | query |

这种命名保证了：
1. **无歧义**：不同 Server 的同名工具不会冲突
2. **可追溯**：从工具名就能看出来源
3. **Hooks 可匹配**：可以在 PreToolUse/PostToolUse 中精确匹配特定 MCP 工具

## 实际 MCP 示例

### Pencil MCP（设计工具）

Pencil MCP 是一个典型的重量级 MCP Server，暴露了大量设计相关工具：

- `mcp__pencil__batch_design` — 批量执行设计操作（插入/更新/删除节点）
- `mcp__pencil__batch_get` — 搜索和读取设计节点
- `mcp__pencil__get_screenshot` — 获取节点截图用于视觉验证
- `mcp__pencil__export_nodes` — 导出为 PNG/JPEG/PDF
- `mcp__pencil__get_guidelines` — 获取设计规范指南
- `mcp__pencil__get_style_guide` — 获取风格指南

这些工具让 Claude Code 能够直接操作设计文件，实现"用自然语言做设计"。

### 数据库 MCP

```jsonc
{
  "mcpServers": {
    "mydb": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost:5432/app"
      }
    }
  }
}
```

连接后可用：
- `mcp__mydb__query` — 执行 SQL 查询
- `mcp__mydb__list_tables` — 列出所有表
- `mcp__mydb__describe_table` — 查看表结构

### 文件系统 MCP

```jsonc
{
  "mcpServers": {
    "fs": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/allowed/path"]
    }
  }
}
```

## MCP 配置方法详解

### 配置层级

| 层级 | 路径 | 作用域 |
|---|---|---|
| 项目级 | `.claude/settings.json` | 仅当前项目 |
| 用户级 | `~/.claude/settings.json` | 所有项目 |

### Server 定义字段

```jsonc
{
  "mcpServers": {
    "<serverName>": {
      "command": "string",    // 启动命令
      "args": ["string"],     // 命令参数
      "env": {},              // 环境变量
      "cwd": "string"         // 可选：工作目录
    }
  }
}
```

### 调试 MCP 连接

1. 确认 MCP Server 包已安装或可通过 `npx` 拉取
2. 检查 `env` 中的凭据是否正确
3. Claude Code 启动时会打印已发现的 MCP 工具数量
4. 如果工具未出现，检查 Server 进程是否成功启动

## MCP 与内置工具的关系

Claude Code 同时拥有**内置工具**和 **MCP 工具**：

| 类别 | 示例 | 特点 |
|---|---|---|
| 内置工具 | Bash, Read, Write, Edit, Grep, Glob | 始终可用，无需配置 |
| MCP 工具 | mcp__pencil__*, mcp__postgres__* | 按需接入，需要配置 |

系统提示中明确指出：**当有专用 MCP 工具可用时，优先使用 MCP 工具而非通用内置工具**。例如，有 Obsidian MCP 时应通过它搜索笔记，而不是用 Grep 在文件系统中搜索。

---

*相关笔记：[10 - Hooks 钩子系统](./10-hooks-system.md) | [12 - 子代理与并行执行](./12-sub-agents.md) | [14 - 设计模式与最佳实践速查](./14-design-patterns.md)*
