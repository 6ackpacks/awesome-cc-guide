# 提示词路由与查询引擎

> 查询系统采用三层结构：数据结构 → 引擎核心 → 运行时适配

---

## 查询系统三层结构

### 第一层：query.py — 数据结构层

```python
@dataclass
class QueryRequest:
    prompt: str

@dataclass
class QueryResponse:
    text: str
```

**职责：** 定义"一次查询长什么样"，最小化的数据契约。

---

### 第二层：query_engine.py — 引擎核心层

**配置对象：**
```python
@dataclass
class QueryEngineConfig:
    max_turns: int = 8              # 最大回合数
    max_budget_tokens: int = 2000   # Token 预算上限
    compact_after_turns: int = 12   # 压缩触发阈值
    structured_output: bool = False # 结构化输出
    structured_retry_limit: int = 2 # 重试次数
```

**核心方法：**
| 方法 | 功能 |
|------|------|
| `submit_message()` | 单轮消息提交，返回 TurnResult |
| `stream_submit_message()` | 流式提交，yield 事件字典 |
| `compact_messages_if_needed()` | 滑动窗口消息压缩 |
| `persist_session()` | 会话持久化到磁盘 |
| `render_summary()` | 渲染工作区摘要 |

---

### 第三层：QueryEngine.py — 运行时适配层

`QueryEngineRuntime` 混入 `PortRuntime` 的路由能力，提供 `route()` 方法。

---

## 提示词路由算法

`PortRuntime.route_prompt()` 的工作流程：

### 步骤 1：分词
```python
tokens = set(prompt.lower().replace('-', ' ').replace('/', ' ').split())
# "run parity audit" → {'run', 'parity', 'audit'}
```

### 步骤 2：匹配评分
对每个命令/工具，计算 token 在以下字段中的匹配数：
- `name` — 模块名称
- `source_hint` — 源文件路径
- `responsibility` — 职责描述

```python
def _score(tokens, module):
    score = 0
    searchable = f"{module.name} {module.source_hint} {module.responsibility}".lower()
    for token in tokens:
        if token in searchable:
            score += 1
    return score
```

### 步骤 3：排序规则
1. 按分数降序
2. 优先保证 command 和 tool 各至少 1 个
3. 剩余按分数填充到 limit 个

### 示例
```
输入: "add file to context"
分词: ['add', 'file', 'to', 'context']

匹配结果:
  command 'context'    → score=2 (匹配 'context')
  command 'add-dir'    → score=1 (匹配 'add')
  tool 'FileReadTool'  → score=1 (匹配 'file')

排序: context(2) > add-dir(1) > FileReadTool(1)
```

---

## 多回合对话循环

```python
def run_turn_loop(self, prompt, limit=5, max_turns=8, structured_output=False):
    results = []
    for turn in range(max_turns):
        current_prompt = prompt if turn == 0 else f"{prompt} [turn {turn+1}]"
        result = engine.submit_message(current_prompt, ...)
        results.append(result)
        if result.stop_reason != 'completed':
            break
    return results
```

**终止条件：**
- 达到 `max_turns`（默认 8）
- `stop_reason` 不是 `'completed'`（如 `'max_budget_reached'`）

---

## 消息压缩策略

```python
def compact_messages_if_needed(self):
    if len(self.mutable_messages) > self.config.compact_after_turns:
        keep = self.config.compact_after_turns
        self.mutable_messages[:] = self.mutable_messages[-keep:]
        self.transcript_store.compact(keep_last=keep)
```

**策略：** 滑动窗口，超过 12 条后只保留最近 12 条。
**效果：** 保持上下文连贯性，防止内存无限增长。

---

## 事件流详解

`stream_submit_message()` yield 的事件类型：

```python
yield {'type': 'message_start', 'session_id': ..., 'prompt': ...}
yield {'type': 'command_match', 'commands': (...)}
yield {'type': 'tool_match', 'tools': (...)}
yield {'type': 'permission_denial', 'denials': [...]}
yield {'type': 'message_delta', 'text': result.output}
yield {'type': 'message_stop', 'usage': {...}, 'stop_reason': ...}
```

**通俗解释：** 快递追踪——不等包裹到了才通知，每个节点实时推送状态。

---

*相关笔记：[五层分层架构](./01-five-layer-architecture.md) | [命令系统与注册表](./05-command-registry.md)*
