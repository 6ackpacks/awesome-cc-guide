# Skills 技能系统

## 概述

Skills 是 Claude Code 的可插拔扩展机制，允许将复杂的、可复用的工作流封装为独立的"技能"单元。用户可以通过 `/skillname` 的方式快速调用，也可以创建自定义 Skill 来扩展 Agent 的能力。

## Skill 的目录结构

每个 Skill 是一个独立目录，包含以下结构：

```
my-skill/
├── SKILL.md          # 技能定义文件（必须）
├── scripts/          # 辅助脚本（可选）
│   ├── run.sh
│   └── validate.js
└── rules/            # 额外规则文件（可选）
    └── conventions.md
```

### SKILL.md — 技能定义文件

这是 Skill 的核心文件，定义了技能的元数据和执行指令：

```markdown
---
name: review-pr
description: 审查 Pull Request 的代码变更，检查质量和潜在问题
trigger:
  - review-pr
  - review
  - pr-review
---

## 执行步骤

1. 获取 PR 的变更文件列表
2. 逐个审查变更文件
3. 检查代码风格、潜在 bug、安全问题
4. 生成审查报告并提出改进建议

## 规则

- 关注逻辑错误而非风格偏好
- 指出潜在的性能问题
- 检查是否有遗漏的测试覆盖
```

### frontmatter 字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | string | 技能的唯一标识名称 |
| `description` | string | 一句话描述技能的功能 |
| `trigger` | string[] | 触发关键词列表，用户输入匹配时激活 |

## 内置技能示例

Claude Code 预装了一组常用技能：

### commit

自动分析暂存区变更，生成规范的 commit message 并提交。遵循 Git 安全协议，自动添加 Co-Authored-By 签名。

### review-pr

审查 Pull Request，分析所有相关 commit 的变更，生成包含 Summary 和 Test Plan 的审查报告。

### tdd

测试驱动开发流程：先编写失败的测试，再实现代码使测试通过，最后重构。引导用户完成完整的红-绿-重构循环。

### simplify

分析指定的代码文件或函数，提出简化建议。关注降低复杂度、减少嵌套、提取公共逻辑等。

### pdf

处理 PDF 文件，提取内容并进行分析。支持分页读取大型 PDF 文档。

## 用户自定义 Skill 的创建方法

### 步骤 1：创建目录

在项目的 `.claude/skills/` 目录下创建新的 Skill 目录：

```bash
mkdir -p .claude/skills/my-custom-skill
```

### 步骤 2：编写 SKILL.md

创建 `SKILL.md` 文件，定义技能的元数据和执行逻辑：

```markdown
---
name: my-custom-skill
description: 描述这个技能做什么
trigger:
  - my-skill
  - custom
---

## 当用户调用此技能时

1. 第一步做什么
2. 第二步做什么
3. 最终输出什么
```

### 步骤 3：添加辅助资源（可选）

- 在 `scripts/` 中放置技能需要调用的脚本
- 在 `rules/` 中放置额外的规则和约定文档

### 步骤 4：测试

在会话中输入 `/my-skill` 验证技能是否被正确识别和执行。

## /skillname 的调用机制

### 调用方式

用户在对话中输入 `/skillname` 或 `/skillname args` 即可调用技能：

```
/commit -m "fix: resolve null pointer exception"
/review-pr 123
/tdd
```

### 匹配流程

1. 用户输入以 `/` 开头的指令
2. 系统在已注册的 Skill 列表中匹配 trigger 关键词
3. 找到匹配的 Skill 后，加载 SKILL.md 中的执行指令
4. Agent 按照指令执行技能定义的工作流
5. 如果传入了参数（如 PR 编号），参数会传递给技能

### 优先级规则

- 内置 CLI 命令（如 `/help`、`/clear`）优先于 Skill
- 完全匹配的 trigger 优先于部分匹配
- 如果一个 Skill 已经在运行，不会重复调用

### 技能上下文

Skill 在执行时可以访问：

- 当前会话的完整上下文
- 项目的文件系统
- 所有可用的工具（Read、Write、Bash 等）
- Memory 系统中的相关记忆

Skill 本质上是一种结构化的 prompt 注入，它不改变 Agent 的能力边界，而是引导 Agent 以特定的流程和规范来完成任务。

*相关笔记：[05 - Memory 持久记忆系统](./05-memory-system.md) | [08 - 沙箱与执行安全](./08-sandbox-security.md)*
