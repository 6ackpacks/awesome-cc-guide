# 系统提示词架构

Claude Code 的行为并非来自训练微调，而是通过一份精心设计的 System Prompt 在运行时注入。这份提示词是 Claude Code 的"操作手册"，定义了它是谁、能做什么、不能做什么。

---

## 六大模块总览

```
System Prompt
├── 1. 身份定义 (Identity)
├── 2. 工具清单 (Tool Definitions)
├── 3. 行为规范 (Behavioral Rules)
├── 4. 安全协议 (Safety Protocol)
├── 5. 输出风格 (Output Style)
└── 6. 记忆系统指令 (Memory Instructions)
```

---

## 模块 1：身份定义

开篇即明确 Claude Code 的角色定位：

> **"You are Claude Code, Anthropic's official CLI for Claude."**

紧接着描述核心能力：
- 拥有一组工具可以在用户的机器上执行操作
- 给定用户的消息，应该使用可用工具来完成任务
- 完整完成任务——不镀金，但也不留半成品 (don't gold-plate, but don't leave it half-done)

这个定义的关键设计意图：
- **"official CLI"** 建立权威性——它不是第三方工具，而是 Anthropic 官方产品
- **"complete the task fully"** 驱动模型追求任务完成而非部分回答
- **工具导向** 从一开始就引导模型思考"用哪个工具"而非"说什么话"

---

## 模块 2：工具清单

系统提示词中最长的部分。每个工具以 JSON Schema 格式定义：

```json
{
  "name": "Edit",
  "description": "Performs exact string replacements in files...",
  "parameters": {
    "type": "object",
    "required": ["file_path", "old_string", "new_string"],
    "properties": {
      "file_path": { "type": "string", "description": "..." },
      "old_string": { "type": "string", "description": "..." },
      "new_string": { "type": "string", "description": "..." }
    }
  }
}
```

工具的 `description` 字段不仅描述功能，还嵌入了大量**使用约束**。例如 Bash 工具的描述中直接写明：

> "IMPORTANT: Avoid using this tool to run `find`, `grep`, `cat`, `head`, `tail`, `sed`, `awk`, or `echo` commands... Instead, use the appropriate dedicated tool"

这是一种"在工具定义中嵌入行为规范"的设计模式——模型每次考虑调用工具时，都会重新阅读这些约束。

详见 [02 - 工具系统设计](./02-tool-system.md)。

---

## 模块 3：行为规范

散布在系统提示词各处的行为指令，控制模型的工作方式：

**搜索策略：**
- 搜索范围不确定时广泛搜索，知道路径时直接 Read
- 先广后窄 (Start broad and narrow down)
- 如果第一种搜索策略没有结果，尝试不同的策略

**文件操作：**
- 绝不主动创建文件，除非绝对必要；优先编辑现有文件
- 绝不主动创建文档文件 (*.md) 或 README，除非明确要求

**沟通风格：**
- 完成任务后用简洁报告回复，只包含要点
- 分享文件路径时始终用绝对路径
- 只在代码片段对理解至关重要时才包含代码（如 bug、函数签名）

---

## 模块 4：安全协议 - NEVER/ALWAYS 红线

这是系统提示词中最严格的部分，使用大写 **NEVER** 和 **ALWAYS** 标记不可违反的规则。

### Git 安全协议

```
NEVER 规则（绝对禁止）：
- NEVER update the git config
- NEVER run destructive git commands (push --force, reset --hard,
  checkout ., restore ., clean -f, branch -D) unless the user
  explicitly requests these actions
- NEVER skip hooks (--no-verify, --no-gpg-sign) unless explicitly requested
- NEVER run force push to main/master, warn the user if they request it
- NEVER use git commands with -i flag (interactive mode not supported)
- NEVER amend commits unless explicitly asked — after hook failure,
  create a NEW commit

ALWAYS 规则（必须遵守）：
- ALWAYS create NEW commits rather than amending
- ALWAYS prefer adding specific files by name rather than "git add -A"
- ALWAYS pass commit message via HEREDOC for good formatting
```

### 文件安全协议

```
- NEVER commit files that likely contain secrets (.env, credentials.json)
- NEVER create files unless absolutely necessary
- You MUST use the Read tool at least once before editing a file
```

### 为什么使用大写 NEVER？

这是 Prompt Engineering 中的一种"强调升级"技术。研究表明，在指令中使用大写和粗体格式可以显著降低模型违反规则的概率。Claude Code 的设计者在关键安全边界上使用了这种策略。

---

## 模块 5：输出风格

控制模型回复的格式和风格：

- 避免使用 emoji（除非用户明确要求）
- 避免在文件中写入 emoji（除非被要求）
- 不要用冒号引导工具调用（用句号结尾）
- 最终响应要简洁，聚焦要点
- 代码片段只在必要时包含

这些规则确保 Claude Code 的输出风格专业、干净、适合开发者阅读。

---

## 模块 6：记忆系统指令

系统提示词中包含关于 CLAUDE.md 的加载和使用指令：

- 会话启动时自动读取 `~/.claude/CLAUDE.md`（全局记忆）
- 自动读取项目根目录的 `CLAUDE.md`（项目记忆）
- 自动读取当前目录及父目录的 `CLAUDE.md`（目录级记忆）
- 三层记忆内容合并后注入到 system-reminder 中

同时还注入动态上下文信息：
- 当前日期
- 当前工作目录
- 平台与 Shell 类型
- 是否在 Git 仓库中
- 模型名称和上下文窗口大小

详见 [04 - CLAUDE.md 项目记忆](./04-claude-md.md)。

---

## System Prompt 的设计哲学

1. **规则内嵌于工具定义** - 不是集中一处写规则，而是把约束放在模型使用工具的决策点上
2. **分层强调** - 普通建议用正常语气，安全红线用大写 NEVER/ALWAYS
3. **示例驱动** - 关键操作给出完整示例（如 HEREDOC 提交格式），不靠模型猜
4. **动态注入** - 环境信息、记忆内容在运行时拼接，而非硬编码
5. **防御性设计** - 假设模型会犯错，在多个位置重复关键规则

---

*相关笔记：[00 - 目录与导航](./00-index.md) | [02 - 工具系统设计](./02-tool-system.md) | [03 - Agent Loop 循环机制](./03-agent-loop.md) | [04 - CLAUDE.md 项目记忆](./04-claude-md.md)*
