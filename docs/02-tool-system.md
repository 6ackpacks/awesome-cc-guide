# 工具系统设计

Claude Code 的所有能力都通过"工具"暴露。模型本身不能直接执行任何操作——它只能输出结构化的工具调用请求，由宿主程序（Claude Code CLI）执行后返回结果。

---

## JSON Schema 定义结构

每个工具在系统提示词中以标准 JSON Schema 格式定义：

```json
{
  "name": "工具名称",
  "description": "功能描述 + 使用约束（关键规则直接写在这里）",
  "parameters": {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "required": ["必填参数列表"],
    "additionalProperties": false,
    "properties": {
      "param_name": {
        "type": "string",
        "description": "参数说明"
      }
    }
  }
}
```

设计要点：
- `additionalProperties: false` 防止模型幻造不存在的参数
- `description` 字段承载大量行为约束，不仅仅是功能说明
- `required` 明确必填项，减少调用错误

---

## 完整工具清单

### 文件操作类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **Read** | 读取文件内容 | 支持文本/图片/PDF/Jupyter；大文件可指定 offset+limit；PDF 超过 10 页必须指定 pages 参数 |
| **Write** | 完整写入文件 | **必须先 Read 再 Write**（除非是新文件）；优先用 Edit 而非 Write 来修改文件 |
| **Edit** | 精确字符串替换 | **old_string 必须在文件中唯一**；必须先 Read 过该文件；保持原文缩进 |
| **NotebookEdit** | 编辑 Jupyter notebook | cell_number 从 0 开始；支持 replace/insert/delete 模式 |

### 搜索类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **Grep** | 内容搜索（基于 ripgrep） | **始终用 Grep，绝不在 Bash 中跑 grep/rg**；支持正则、glob 过滤、多行匹配 |
| **Glob** | 文件名模式匹配 | 按修改时间排序返回；用于按名称查找文件 |

### 执行类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **Bash** | 执行 shell 命令 | **专用工具能做的事不要用 Bash**（不要用 Bash 跑 cat/grep/find/echo）；默认 120s 超时，最长 600s；支持后台运行 |

### 网络类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **WebFetch** | 抓取网页内容 | 无法访问需认证的页面；自动 HTTP 升级 HTTPS；15 分钟缓存 |
| **WebSearch** | 网络搜索 | 搜索时必须使用正确的当前年份；结果必须附带 Sources 链接 |

### 代理与任务类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **Agent** | 派生子代理执行复杂子任务 | 子代理有独立上下文，适合开放式搜索和多轮探索 |
| **TaskCreate** | 创建后台任务 | 任务可并行执行 |
| **TaskUpdate** | 更新任务状态 | 配合 TaskCreate 使用 |
| **TaskList** | 列出任务 | 查看所有任务状态 |

### 交互类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **AskUserQuestion** | 向用户提问 | 当缺少关键信息时使用，避免猜测 |
| **Skill** | 调用斜杠命令 | 如 `/commit`、`/review-pr`；匹配到 skill 时**必须先调用再回复** |

### 环境管理类

| 工具 | 用途 | 关键约束 |
|------|------|---------|
| **EnterWorktree** | 创建 git worktree | **只在用户明确说"worktree"时使用** |
| **ExitWorktree** | 退出 worktree | 支持 keep 或 remove 两种退出方式 |
| **CronCreate** | 创建定时任务 | 用于周期性自动化 |

---

## 隐式优先级规则

Claude Code 的系统提示词建立了一套"专用工具优先"的隐式规则体系：

```
优先级从高到低：

专用工具 > Bash 通用命令
────────────────────────
搜索文件  → 用 Glob，不要用 find/ls
搜索内容  → 用 Grep，不要用 grep/rg
读取文件  → 用 Read，不要用 cat/head/tail
编辑文件  → 用 Edit，不要用 sed/awk
写入文件  → 用 Write，不要用 echo >
与用户沟通 → 直接输出文本，不要用 echo/printf
```

为什么？系统提示词明确说明：

> "While the Bash tool can do similar things, it's better to use the built-in tools as they provide a better user experience and make it easier to review tool calls and give permission."

这个设计有三个目的：
1. **可审计性** - 专用工具的参数结构化，比 Bash 命令更容易审查
2. **安全性** - 专用工具有内置的权限检查，Bash 命令更难控制
3. **用户体验** - 专用工具的输出格式化更好，更易阅读

---

## Edit 工具的精妙设计

Edit 是使用最频繁的工具之一，其约束设计值得专门分析：

```
约束 1：old_string 必须唯一
→ 如果不唯一，工具会报错
→ 要么提供更多上下文使其唯一，要么用 replace_all

约束 2：必须先 Read 再 Edit
→ 工具会检查是否在本次对话中 Read 过该文件
→ 防止模型基于猜测进行编辑

约束 3：保持原文缩进
→ Read 输出带行号前缀，Edit 内容不能包含行号
→ 必须精确匹配原始缩进（tab vs space）
```

这三条约束共同确保编辑操作的精确性和安全性。

---

## 工具调用的 API 格式

模型通过特定的输出格式触发工具调用：

```
模型输出 (stop_reason: "tool_use"):
{
  "type": "tool_use",
  "id": "toolu_xxx",
  "name": "Edit",
  "input": {
    "file_path": "/path/to/file.py",
    "old_string": "def sync_func():",
    "new_string": "async def sync_func():"
  }
}

宿主程序执行后返回:
{
  "type": "tool_result",
  "tool_use_id": "toolu_xxx",
  "content": "Successfully edited file."
}
```

模型可以在一次输出中调用**多个工具**（并行调用），宿主程序并行执行后一次性返回所有结果。

---

## MCP 扩展工具

通过 MCP (Model Context Protocol)，外部进程可以向 Claude Code 注册自定义工具。这些工具以 `mcp__serverName__toolName` 格式命名，与内置工具共享相同的 JSON Schema 定义结构。

例如设计工具：
- `mcp__pencil__batch_design` - 批量设计操作
- `mcp__pencil__batch_get` - 批量获取节点
- `mcp__pencil__get_screenshot` - 获取设计截图

MCP 工具的注入机制：
1. MCP 服务器在本地启动
2. 服务器向 Claude Code 注册工具定义（JSON Schema）
3. 工具定义被追加到系统提示词的工具清单中
4. 模型可以像调用内置工具一样调用 MCP 工具

---

*相关笔记：[00 - 目录与导航](./00-index.md) | [01 - 系统提示词架构](./01-system-prompt.md) | [03 - Agent Loop 循环机制](./03-agent-loop.md) | [04 - CLAUDE.md 项目记忆](./04-claude-md.md)*
