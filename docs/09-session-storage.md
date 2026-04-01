# 三层会话存储

> 三种记忆各司其职：工作记忆 / 日记本 / 监控录像

---

## 架构概览

```
┌─────────────────────────────────────┐
│ TranscriptStore (内存层)             │
│ - 实时对话记录                       │
│ - 滑动窗口压缩                       │
│ - 速度最快，关机即失                  │
└──────────────┬──────────────────────┘
               ↓ flush()
┌─────────────────────────────────────┐
│ SessionStore (磁盘层)                │
│ - JSON 序列化持久化                  │
│ - 支持按 session_id 恢复             │
│ - .port_sessions/*.json             │
└──────────────┬──────────────────────┘
               ↓
┌─────────────────────────────────────┐
│ HistoryLog (审计层)                  │
│ - 结构化操作事件                     │
│ - Markdown 格式输出                  │
│ - 事后追溯和问题排查                 │
└─────────────────────────────────────┘
```

---

## 第一层：TranscriptStore（工作记忆）

```python
@dataclass
class TranscriptStore:
    entries: list[str] = field(default_factory=list)
    flushed: bool = False

    def append(self, entry: str) -> None:
        self.entries.append(entry)

    def compact(self, keep_last: int = 10) -> None:
        if len(self.entries) > keep_last:
            self.entries[:] = self.entries[-keep_last:]

    def replay(self) -> tuple[str, ...]:
        return tuple(self.entries)

    def flush(self) -> None:
        self.flushed = True
```

**特点：**
- 内存中运行，速度最快
- 支持追加、压缩、回放、刷新
- `compact()` 实现滑动窗口（默认保留最近 10 条）
- `flushed` 标志防止重复持久化

---

## 第二层：SessionStore（日记本）

```python
@dataclass(frozen=True)
class StoredSession:
    session_id: str
    messages: tuple[str, ...]
    input_tokens: int
    output_tokens: int

def save_session(session: StoredSession, directory: Path = None) -> Path:
    path = target_dir / f'{session.session_id}.json'
    path.write_text(json.dumps(asdict(session), indent=2))
    return path

def load_session(session_id: str, directory: Path = None) -> StoredSession:
    path = target_dir / f'{session_id}.json'
    data = json.loads(path.read_text())
    return StoredSession(**data)
```

**特点：**
- 不可变 StoredSession 数据结构
- JSON 格式存储（可读性 + 通用性）
- 默认目录：`.port_sessions/`
- 支持会话恢复

---

## 第三层：HistoryLog（监控录像）

```python
@dataclass(frozen=True)
class HistoryEvent:
    title: str
    detail: str

@dataclass
class HistoryLog:
    events: list[HistoryEvent] = field(default_factory=list)

    def add(self, title: str, detail: str) -> None:
        self.events.append(HistoryEvent(title=title, detail=detail))

    def as_markdown(self) -> str:
        lines = ['# Session History', '']
        for event in self.events:
            lines.append(f'## {event.title}')
            lines.append(event.detail)
            lines.append('')
        return '\n'.join(lines)
```

**典型事件类型：**
- `'context'` — 工作区上下文信息
- `'registry'` — 命令/工具注册表统计
- `'routing'` — 路由匹配结果
- `'execution'` — 执行统计
- `'turn'` — 轮次结果
- `'session_store'` — 会话存储路径

---

## 消息压缩策略

```python
# 在 QueryEnginePort 中
def compact_messages_if_needed(self):
    if len(self.mutable_messages) > self.config.compact_after_turns:
        keep = self.config.compact_after_turns  # 默认 12
        self.mutable_messages[:] = self.mutable_messages[-keep:]
        self.transcript_store.compact(keep_last=keep)
```

**效果：**
```
原始消息: [m1, m2, m3, ..., m15]
compact_after_turns = 12
压缩后: [m4, m5, m6, ..., m15]  (保留最近 12 条)
```

---

## 通俗类比

| 层次 | 类比 | 特点 |
|------|------|------|
| TranscriptStore | 白板笔记 | 快速但易失 |
| SessionStore | 正式会议纪要 | 持久但需整理 |
| HistoryLog | 安保监控录像 | 完整但主要用于追溯 |

---

*相关笔记：[提示词路由与查询引擎](./03-prompt-routing.md) | [成本追踪与可观测性](./10-cost-tracking.md)*
