# Agent Loop 循环机制

Agent Loop 是 Claude Code 的心脏。它不是简单的"问答"，而是一个自主执行循环——模型反复调用工具、观察结果、决定下一步，直到任务完成。

---

## 核心逻辑：while 循环

用伪代码表达 Agent Loop 的本质：

```python
def agent_loop(user_message):
    messages = [system_prompt, user_message]

    while True:
        response = claude_api.send(messages)

        if response.stop_reason == "end_turn":
            # 模型认为任务完成，输出最终回复
            return response.text

        if response.stop_reason == "tool_use":
            # 模型想调用工具
            tool_results = []
            for tool_call in response.tool_calls:
                result = execute_tool(tool_call)
                tool_results.append(result)

            # 把工具结果追加到消息历史
            messages.append(response)        # 模型的工具调用
            messages.append(tool_results)     # 工具执行结果

            # 继续循环——让模型看到结果后决定下一步
            continue
```

关键洞察：**模型自己决定什么时候停止**。宿主程序不判断任务是否完成，只负责执行工具和传递结果。

---

## 传统对话 vs Agent Loop

| 维度 | 传统 LLM 对话 | Claude Code Agent Loop |
|------|-------------|----------------------|
| **交互模式** | 一问一答 | 一个请求触发多轮自主执行 |
| **API 调用** | 1 次 | N 次（直到 stop_reason 不再是 tool_use） |
| **决策者** | 用户决定下一步 | 模型自主决定下一步 |
| **中间状态** | 无 | 每轮工具结果都追加到上下文 |
| **能力边界** | 只能生成文本 | 可以读写文件、执行命令、搜索代码 |
| **错误处理** | 用户看到错误自己处理 | 模型看到错误尝试自行修复 |
| **上下文增长** | 线性（用户消息） | 快速增长（每轮加工具调用+结果） |
| **终止条件** | 模型回复后结束 | 模型主动选择 end_turn |

---

## 真实示例：将同步函数改为异步

用户请求："把 data_loader.py 里的 fetch_data 函数改成异步的"

### 第 1 轮：查找文件

```
模型思考: 需要先找到文件，看当前内容
模型输出: tool_use → Grep
  pattern: "def fetch_data"
  type: "py"

工具返回:
  src/data_loader.py:23: def fetch_data(url, timeout=30):
```

### 第 2 轮：读取文件

```
模型思考: 找到了，读取完整内容理解上下文
模型输出: tool_use → Read
  file_path: "/project/src/data_loader.py"

工具返回:
  1  import requests
  2  import json
  ...
  23 def fetch_data(url, timeout=30):
  24     response = requests.get(url, timeout=timeout)
  25     return response.json()
```

### 第 3 轮：修改导入 + 修改函数（并行调用）

```
模型思考: 需要改 import 和函数定义，两处修改互不依赖，可以并行
模型输出: [两个并行 tool_use]

  tool_use 1 → Edit
    file_path: "/project/src/data_loader.py"
    old_string: "import requests"
    new_string: "import aiohttp"

  tool_use 2 → Edit
    file_path: "/project/src/data_loader.py"
    old_string: "def fetch_data(url, timeout=30):\n    response = requests.get(url, timeout=timeout)\n    return response.json()"
    new_string: "async def fetch_data(url, timeout=30):\n    async with aiohttp.ClientSession() as session:\n        async with session.get(url, timeout=aiohttp.ClientTimeout(total=timeout)) as response:\n            return await response.json()"

工具返回: 两个 "Successfully edited file."
```

### 第 4 轮：检查调用方

```
模型思考: 函数变成异步了，调用方也需要修改，先搜索谁在调用
模型输出: tool_use → Grep
  pattern: "fetch_data\("
  type: "py"

工具返回:
  src/data_loader.py:23: async def fetch_data(url, timeout=30):
  src/pipeline.py:45:     data = fetch_data(api_url)
  tests/test_loader.py:12:     result = fetch_data("http://example.com")
```

### 第 5 轮：修改调用方

```
模型思考: pipeline.py 的调用需要加 await，测试也需要更新
模型输出: [两个并行 tool_use → Read]
  读取 pipeline.py 和 test_loader.py
```

### 第 6 轮：执行修改

```
模型输出: [多个并行 Edit]
  修改 pipeline.py 和 test_loader.py 中的调用
```

### 第 7 轮：验证

```
模型输出: tool_use → Bash
  command: "cd /project && python -m pytest tests/test_loader.py -x"

工具返回: 测试通过
```

### 第 8 轮：完成（stop_reason: "end_turn"）

```
模型输出: 纯文本回复
  "已将 fetch_data 改为异步函数。修改涉及三个文件：
   - src/data_loader.py: 函数改为 async，requests 替换为 aiohttp
   - src/pipeline.py: 调用处添加 await
   - tests/test_loader.py: 测试改为 async
   所有测试通过。"
```

**8 轮 API 调用，用户只发送了 1 条消息。** 这就是 Agent Loop 的威力。

---

## 循环终止条件

Agent Loop 在以下情况终止：

| 条件 | 说明 |
|------|------|
| `stop_reason == "end_turn"` | 模型主动结束，认为任务完成 |
| `stop_reason == "max_tokens"` | 单次回复达到 token 上限，需要继续 |
| 上下文窗口耗尽 | 消息历史超过窗口大小，需要摘要压缩 |
| 用户中断 | 用户按 Ctrl+C 或 ESC 中断执行 |
| 超时 | 单个工具执行超时（Bash 默认 120s） |

注意：`max_tokens` 并不意味着失败——宿主程序通常会自动继续，让模型接续未完成的工作。

---

## 多工具并行调用

Claude Code 支持模型在一次输出中请求多个工具调用：

```json
{
  "stop_reason": "tool_use",
  "content": [
    { "type": "text", "text": "我需要同时检查两个文件..." },
    { "type": "tool_use", "name": "Read", "input": {"file_path": "a.py"} },
    { "type": "tool_use", "name": "Read", "input": {"file_path": "b.py"} }
  ]
}
```

并行调用的典型场景：
- 同时读取多个相关文件
- 同时搜索不同模式的代码
- 同时运行 `git status` 和 `git diff`
- 同时编辑多个互不依赖的文件

系统提示词中明确指导模型何时并行：

> "When multiple independent pieces of information are requested and all commands are likely to succeed, run multiple tool calls in parallel for optimal performance."

---

## 上下文增长的代价

Agent Loop 的每一轮都在消耗上下文窗口：

```
轮次 1: system_prompt(~8K) + user_msg(~100) + response(~200) + tool_result(~500)
轮次 2: 上面全部 + response(~300) + tool_result(~2000)  ← Read 返回整个文件
轮次 3: 上面全部 + response(~500) + tool_result(~100)
...

5-10 轮后，上下文可能已经消耗 50K+ tokens
```

这就是为什么 Claude Code 使用 1M token 上下文窗口——复杂任务的 Agent Loop 可能执行数十轮，每轮都累积上下文。当窗口接近耗尽时，系统会自动进行上下文压缩（摘要历史消息）。

---

*相关笔记：[00 - 目录与导航](./00-index.md) | [01 - 系统提示词架构](./01-system-prompt.md) | [02 - 工具系统设计](./02-tool-system.md) | [04 - CLAUDE.md 项目记忆](./04-claude-md.md)*
