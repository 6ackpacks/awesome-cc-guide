# 不可变数据与类型安全

> frozen=True 贯穿 15+ 个核心数据类，用不可变性换取安全性

---

## 设计哲学

**原则：** 除非有明确的可变需求，否则所有数据类都用 `frozen=True`。

**通俗解释：** 银行回执单是打印的，谁都不能涂改。信息有误不在原单改，重新打一张。

---

## 不可变 vs 可变对照表

### Frozen（不可变）— 用于值对象

| 数据类 | 用途 |
|--------|------|
| `PortingModule` | 命令/工具元数据 |
| `PermissionDenial` | 权限拒绝记录 |
| `PortContext` | 工作区上下文 |
| `WorkspaceSetup` | 环境配置 |
| `SetupReport` | 启动报告 |
| `QueryEngineConfig` | 引擎配置 |
| `TurnResult` | 回合结果 |
| `RoutedMatch` | 路由匹配结果 |
| `StoredSession` | 存储的会话 |
| `HistoryEvent` | 历史事件 |
| `PrefetchResult` | 预取结果 |
| `DeferredInitResult` | 延迟初始化结果 |
| `ToolExecution` | 工具执行结果 |
| `CommandExecution` | 命令执行结果 |
| `MirroredCommand/Tool` | 镜像执行器 |
| `ExecutionRegistry` | 执行注册表 |
| `ToolPermissionContext` | 权限上下文 |
| `CommandGraph` | 命令图 |
| `BootstrapGraph` | 启动图 |
| `ToolPool` | 工具池 |

### Mutable（可变）— 用于有状态实体

| 数据类 | 用途 | 为什么可变 |
|--------|------|-----------|
| `TranscriptStore` | 对话记录 | 需要 append/compact |
| `HistoryLog` | 历史日志 | 需要动态添加事件 |
| `QueryEnginePort` | 查询引擎 | 维护会话状态 |
| `CostTracker` | 成本追踪 | 累积记录 |
| `UsageSummary` | 用量统计 | 累积计数 |

---

## 容器类型选择策略

```python
# 不可变序列 → tuple（命令/工具列表）
commands: tuple[PortingModule, ...]

# 可变序列 → list（会话消息）
mutable_messages: list[str]

# 不可变集合 → frozenset（黑名单）
deny_names: frozenset[str]

# 可变映射 → dict（流式事件）
event: dict[str, Any]
```

---

## 类型提示覆盖

所有模块使用 `from __future__ import annotations`：

```python
from __future__ import annotations

def build_port_context(base: Path | None = None) -> PortContext:
    ...
```

**优势：**
- 支持前向引用
- 简化类型注解语法（`X | None` 替代 `Optional[X]`）
- 提升 IDE 自动补全质量

---

## LRU 缓存单例模式

```python
@lru_cache(maxsize=1)
def load_command_snapshot() -> tuple[PortingModule, ...]:
    raw_entries = json.loads(SNAPSHOT_PATH.read_text())
    return tuple(PortingModule(...) for entry in raw_entries)

# 模块级常量
PORTED_COMMANDS = load_command_snapshot()
```

**三重保证：**
1. **懒加载** — 不用不加载
2. **单例语义** — `maxsize=1` 全局一份
3. **线程安全** — 返回不可变 tuple

**通俗解释：** 第一次查黄页时，把结果抄到冰箱贴上。以后直接看冰箱，不翻黄页。

---

## 工厂方法模式

```python
# 多种构造方式
engine = QueryEnginePort.from_workspace(manifest, config)
engine = QueryEnginePort.from_saved_session(session_id)
ctx = ToolPermissionContext.from_iterables(deny_names, deny_prefixes)
```

**语义化构造：** 不同场景用不同工厂方法，隐藏复杂初始化逻辑。

---

*相关笔记：[快照驱动移植模式](./06-snapshot-driven-porting.md) | [设计模式速查表](./14-design-patterns.md)*
