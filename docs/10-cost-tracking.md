# 成本追踪与可观测性

> AI 应用的每次 API 调用都有真实货币成本，追踪系统是刚需

---

## 成本追踪三组件

### CostTracker — 累积式记录器

```python
@dataclass
class CostTracker:
    total_units: int = 0
    events: list[str] = field(default_factory=list)

    def record(self, label: str, units: int) -> None:
        self.total_units += units
        self.events.append(f'{label}:{units}')
```

**特点：**
- 可变 dataclass（需要累积）
- 只做加法，不做减法 → 保证计费数据不可篡改
- events 保留完整历史 → 支持审计

---

### costHook — 函数式钩子适配器

```python
def apply_cost_hook(tracker: CostTracker, label: str, units: int) -> CostTracker:
    tracker.record(label, units)
    return tracker
```

**设计理念：** 零侵入式采集。新增工具或服务时，成本追踪自动生效。

---

### UsageSummary — Token 级别追踪

```python
@dataclass
class UsageSummary:
    input_tokens: int = 0
    output_tokens: int = 0

    def add_turn(self, prompt: str, output: str) -> None:
        self.input_tokens += len(prompt.split())
        self.output_tokens += len(output.split())
```

**与 CostTracker 的区别：**
- CostTracker：通用计费单位（units）
- UsageSummary：特定于 Token 的细粒度追踪

---

## 事件流架构

`stream_submit_message()` 基于 Python Generator 实现实时事件推送：

```python
def stream_submit_message(self, prompt, matched_commands, matched_tools, denied_tools):
    yield {'type': 'message_start', 'session_id': self.session_id}
    yield {'type': 'command_match', 'commands': matched_commands}
    yield {'type': 'tool_match', 'tools': matched_tools}
    yield {'type': 'permission_denial', 'denials': [...]}

    result = self.submit_message(prompt, ...)

    yield {'type': 'message_delta', 'text': result.output}
    yield {'type': 'message_stop', 'usage': {...}, 'stop_reason': result.stop_reason}
```

**事件类型清单：**

| 事件类型 | 时机 | 包含数据 |
|---------|------|---------|
| `message_start` | 处理开始 | session_id, prompt |
| `command_match` | 命令匹配完成 | 匹配的命令列表 |
| `tool_match` | 工具匹配完成 | 匹配的工具列表 |
| `permission_denial` | 权限拒绝 | 拒绝详情 |
| `message_delta` | 输出产生 | 输出文本 |
| `message_stop` | 处理结束 | usage, stop_reason |

**优势：**
- **低延迟** — 有结果就推，不等全部完成
- **内存友好** — Generator 惰性求值
- **可扩展** — 新增事件类型只加一个 yield

---

## 可观测性体系

```
成本追踪 (CostTracker)
    ↓ 记录每次 API 调用的计费单位
Token 统计 (UsageSummary)
    ↓ 区分输入/输出 Token
事件流 (stream_submit_message)
    ↓ 实时推送处理进度
历史日志 (HistoryLog)
    ↓ 结构化事件审计
会话持久化 (SessionStore)
    → 完整会话可回溯
```

---

## 实际开发启示

**场景：API 网关成本监控**

```python
@dataclass
class ApiCostTracker:
    total_cost_cents: int = 0
    events: list[str] = field(default_factory=list)

    def record_api_call(self, endpoint: str, tokens_used: int):
        cost = tokens_used * 3  # 每 token 3 分钱
        self.total_cost_cents += cost
        self.events.append(f'{endpoint}:{tokens_used}tok:{cost}cents')

    def get_report(self) -> str:
        return f"Total: ${self.total_cost_cents/100:.2f}, Calls: {len(self.events)}"
```

---

*相关笔记：[三层会话存储](./09-session-storage.md) | [插件/钩子/技能三层扩展](./11-plugin-hook-skill.md)*
