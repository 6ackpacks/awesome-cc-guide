# 13 - 搭建自己的 Agent 指南

## 从 Claude Code 提炼的 Agent 公式

观察 Claude Code 的架构，可以提炼出构建 Agent 的三要素公式：

```
Agent = System Prompt + Tool Definitions + Agent Loop
```

| 要素 | Claude Code 中的体现 | 你的项目中的对应 |
|---|---|---|
| System Prompt | 包含角色定义、工具使用指南、红线规则、CLAUDE.md 内容 | 定义 Agent 的角色、能力边界、行为准则 |
| Tool Definitions | Bash, Read, Write, Edit, Grep, Glob, Agent, MCP 工具等 | 你为 Agent 定义的函数/API |
| Agent Loop | while 循环：发送消息 → 检查 tool_use → 执行工具 → 返回结果 | 同样的 while 循环 |

## 用 Python SDK 搭建 Mini Agent

以下是一个完整的、可运行的最小 Agent 实现：

```python
import anthropic
import json

client = anthropic.Anthropic()  # 从 ANTHROPIC_API_KEY 环境变量读取

# ── 1. 定义工具 ──────────────────────────────────
tools = [
    {
        "name": "read_file",
        "description": "读取指定路径的文件内容",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {
                    "type": "string",
                    "description": "文件的绝对路径"
                }
            },
            "required": ["path"]
        }
    },
    {
        "name": "write_file",
        "description": "将内容写入指定路径的文件",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {
                    "type": "string",
                    "description": "文件的绝对路径"
                },
                "content": {
                    "type": "string",
                    "description": "要写入的内容"
                }
            },
            "required": ["path", "content"]
        }
    },
    {
        "name": "run_command",
        "description": "执行 shell 命令并返回输出",
        "input_schema": {
            "type": "object",
            "properties": {
                "command": {
                    "type": "string",
                    "description": "要执行的 shell 命令"
                }
            },
            "required": ["command"]
        }
    }
]

# ── 2. 工具执行器 ────────────────────────────────
import subprocess, os

def execute_tool(name: str, input: dict) -> str:
    if name == "read_file":
        with open(input["path"], "r") as f:
            return f.read()
    elif name == "write_file":
        with open(input["path"], "w") as f:
            f.write(input["content"])
        return f"已写入 {input['path']}"
    elif name == "run_command":
        result = subprocess.run(
            input["command"], shell=True,
            capture_output=True, text=True, timeout=30
        )
        return result.stdout + result.stderr
    else:
        return f"未知工具: {name}"

# ── 3. System Prompt ─────────────────────────────
SYSTEM_PROMPT = """你是一个代码助手 Agent。你可以读写文件和执行命令。

规则：
- 修改文件前先读取确认
- 不要执行破坏性命令（rm -rf 等）
- 每步操作后简要说明做了什么
"""

# ── 4. Agent Loop ────────────────────────────────
def agent_loop(user_message: str):
    messages = [{"role": "user", "content": user_message}]

    while True:
        # 调用 Claude API
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=SYSTEM_PROMPT,
            tools=tools,
            messages=messages,
        )

        # 收集 assistant 回复
        messages.append({"role": "assistant", "content": response.content})

        # 检查是否需要调用工具
        if response.stop_reason != "tool_use":
            # 没有工具调用，Agent 完成
            for block in response.content:
                if hasattr(block, "text"):
                    print(block.text)
            break

        # 执行所有工具调用并收集结果
        tool_results = []
        for block in response.content:
            if block.type == "tool_use":
                print(f"  [工具调用] {block.name}({json.dumps(block.input, ensure_ascii=False)[:80]})")
                result = execute_tool(block.name, block.input)
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": result,
                })

        # 将工具结果送回，继续循环
        messages.append({"role": "user", "content": tool_results})

# ── 5. 启动 ─────────────────────────────────────
if __name__ == "__main__":
    agent_loop("请读取 main.py 文件，找出所有 TODO 注释，并生成一个 TODO.md 汇总")
```

**这就是一个完整的 Agent。** 核心只有 agent_loop 中的 while 循环——不到 30 行。

## 工具定义的最佳实践

从 Claude Code 的工具定义中学到的要点：

### 1. 用 JSON Schema 严格约束参数

```python
{
    "input_schema": {
        "type": "object",
        "properties": {
            "path": {
                "type": "string",
                "description": "文件的绝对路径，不能是相对路径"  # 明确约束
            }
        },
        "required": ["path"]  # 标记必填
    }
}
```

### 2. Description 是最重要的字段

Claude Code 的工具 description 极其详细，包含：
- 什么时候该用这个工具
- 什么时候**不该**用这个工具
- 使用注意事项和限制
- 具体示例

```python
{
    "name": "search_code",
    "description": (
        "在代码库中搜索匹配的内容。使用 ripgrep 语法。\n"
        "- 用于查找函数定义、变量引用、特定模式\n"
        "- 不要用于查找文件名（用 glob 工具代替）\n"
        "- 支持正则表达式\n"
        "- 示例 pattern: 'def process_.*\\('"
    )
}
```

### 3. 专用工具优于通用工具

Claude Code 有 Read 专门读文件、Grep 专门搜索、Glob 专门找文件——而不是只提供一个 Bash 工具什么都用它做。

```python
# 差：一个万能工具
tools = [{"name": "bash", "description": "执行任意命令"}]

# 好：职责分离的专用工具
tools = [
    {"name": "read_file", "description": "读取文件内容"},
    {"name": "search_content", "description": "搜索文件内容"},
    {"name": "find_files", "description": "按模式查找文件"},
    {"name": "run_tests", "description": "运行测试套件"},
]
```

## Agent Loop 的实现要点

### 关键判断：stop_reason

```python
if response.stop_reason == "tool_use":
    # Claude 想调用工具 → 执行工具 → 继续循环
    pass
elif response.stop_reason == "end_turn":
    # Claude 认为任务完成 → 输出结果 → 退出循环
    break
elif response.stop_reason == "max_tokens":
    # 输出被截断 → 可能需要继续
    pass
```

### 防止无限循环

设置最大迭代次数：

```python
MAX_ITERATIONS = 50

for i in range(MAX_ITERATIONS):
    response = client.messages.create(...)
    if response.stop_reason != "tool_use":
        break
    # ... 执行工具
else:
    print("警告：达到最大迭代次数，强制退出")
```

## 记忆系统的简化实现

Claude Code 使用 CLAUDE.md 文件作为持久记忆。你可以简化实现：

```python
import os

MEMORY_FILE = ".agent-memory.md"

def load_memory() -> str:
    if os.path.exists(MEMORY_FILE):
        with open(MEMORY_FILE) as f:
            return f.read()
    return ""

def save_memory(content: str):
    with open(MEMORY_FILE, "w") as f:
        f.write(content)

# 在 system prompt 中注入记忆
memory = load_memory()
system_prompt = f"{SYSTEM_PROMPT}\n\n# 项目记忆\n{memory}"
```

每次会话结束时，让 Agent 自己总结关键信息并写入记忆文件。

## 权限控制的简化实现

Claude Code 的三档权限（允许 / 确认 / 拒绝）可以简化为：

```python
# 权限白名单
ALLOWED_TOOLS = {"read_file", "search_content", "find_files"}
CONFIRM_TOOLS = {"write_file", "run_command"}
BLOCKED_TOOLS = {"delete_file", "run_as_root"}

def check_permission(tool_name: str, tool_input: dict) -> bool:
    if tool_name in BLOCKED_TOOLS:
        print(f"[拒绝] {tool_name} 被禁止")
        return False
    if tool_name in CONFIRM_TOOLS:
        answer = input(f"[确认] 允许执行 {tool_name}? (y/n): ")
        return answer.lower() == "y"
    return True  # ALLOWED_TOOLS 直接放行
```

## 从 10 行到完整 Agent 的渐进路径

| 阶段 | 代码量 | 能力 |
|---|---|---|
| **v0: 最小循环** | ~10 行 | 单轮 tool_use 循环，1 个工具 |
| **v1: 多工具** | ~50 行 | 3-5 个专用工具，完整 Agent Loop |
| **v2: 加记忆** | ~80 行 | CLAUDE.md 式持久记忆 |
| **v3: 加权限** | ~120 行 | 三档权限控制 |
| **v4: 加子代理** | ~200 行 | Agent 工具套娃，并行执行 |
| **v5: 加 MCP** | ~300 行 | 接入外部 MCP Server |

**建议**：从 v0 开始，每次只加一层。在每个阶段充分测试后再进入下一阶段。不要一开始就追求完整架构。

```python
# v0：世界上最小的 Agent（约 10 行核心逻辑）
import anthropic
client = anthropic.Anthropic()

messages = [{"role": "user", "content": "用 Python 写一个快速排序"}]
while True:
    r = client.messages.create(
        model="claude-sonnet-4-20250514", max_tokens=4096,
        messages=messages, tools=[{
            "name": "save", "description": "保存代码到文件",
            "input_schema": {"type":"object","properties":{"code":{"type":"string"}},"required":["code"]}
        }]
    )
    messages.append({"role":"assistant","content":r.content})
    if r.stop_reason != "tool_use": break
    for b in r.content:
        if b.type == "tool_use":
            open("output.py","w").write(b.input["code"])
            messages.append({"role":"user","content":[{"type":"tool_result","tool_use_id":b.id,"content":"已保存"}]})
```

---

*相关笔记：[12 - 子代理与并行执行](./12-sub-agents.md) | [14 - 设计模式与最佳实践速查](./14-design-patterns.md) | [11 - MCP 协议集成](./11-mcp-integration.md)*
