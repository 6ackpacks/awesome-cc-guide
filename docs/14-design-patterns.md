# 设计模式速查表

> Claude Code 项目中使用的 7 大设计模式，附代码位置和应用场景

---

## 模式总览

| 设计模式 | 应用位置 | 核心价值 |
|---------|---------|---------|
| 注册表模式 | ExecutionRegistry | 按名称查找，统一执行 |
| 工厂方法 | QueryEnginePort.from_*() | 语义化构造 |
| 适配器模式 | MirroredCommand/Tool | 异构接口统一 |
| 观察者模式 | Hooks + 事件流 | 生产消费解耦 |
| 策略模式 | QueryEngineConfig | 运行时行为切换 |
| 端口/适配器 | QueryEnginePort | 核心逻辑与基础设施分离 |
| 单例模式 | @lru_cache(maxsize=1) | 全局一份，懒加载 |

---

## 1. 注册表模式 (Registry Pattern)

**位置：** `execution_registry.py`

```python
@dataclass(frozen=True)
class ExecutionRegistry:
    commands: tuple[MirroredCommand, ...]
    tools: tuple[MirroredTool, ...]

    def command(self, name: str) -> MirroredCommand | None:
        return next((c for c in self.commands if c.name == name), None)

    def tool(self, name: str) -> MirroredTool | None:
        return next((t for t in self.tools if t.name == name), None)
```

**价值：** 调用方只需知道名字，不需了解具体实现。

---

## 2. 工厂方法 (Factory Method)

**位置：** `query_engine.py`, `permissions.py`

```python
# 多种构造方式
engine = QueryEnginePort.from_workspace(manifest, config)
engine = QueryEnginePort.from_saved_session(session_id)
ctx = ToolPermissionContext.from_iterables(deny_names, deny_prefixes)
```

**价值：** 隐藏复杂初始化逻辑，语义清晰。

---

## 3. 适配器模式 (Adapter)

**位置：** `execution_registry.py`

```python
@dataclass(frozen=True)
class MirroredCommand:
    name: str
    source_hint: str

    def execute(self, prompt: str) -> str:
        return execute_command(self.name, prompt).message
```

**价值：** 将底层 `execute_command()` 函数适配为统一的对象接口。

---

## 4. 观察者模式 (Observer)

**位置：** `hooks/` 系统 + `stream_submit_message()`

```python
# 事件流：生产者不关心消费者
for event in engine.stream_submit_message(prompt, ...):
    if event['type'] == 'progress':
        update_ui(event)
```

**价值：** 生产消费解耦，新增消费者无需修改生产者。

---

## 5. 策略模式 (Strategy)

**位置：** `query_engine.py`

```python
@dataclass
class QueryEngineConfig:
    max_turns: int = 8
    max_budget_tokens: int = 2000
    compact_after_turns: int = 12
    structured_output: bool = False
```

**价值：** 通过替换配置改变引擎行为，无需修改代码。

---

## 6. 端口/适配器架构 (Port/Adapter)

**位置：** `QueryEnginePort` + `QueryEngineRuntime`

- **Port（端口）：** `QueryEnginePort` 定义查询、提交、持久化接口
- **Adapter（适配器）：** `QueryEngineRuntime` 连接到实际运行时

**价值：** 核心引擎可独立于具体运行时测试。

---

## 7. 单例/缓存模式

**位置：** `commands.py`, `tools.py`

```python
@lru_cache(maxsize=1)
def load_command_snapshot() -> tuple[PortingModule, ...]:
    return tuple(PortingModule(...) for entry in json.loads(SNAPSHOT_PATH.read_text()))

PORTED_COMMANDS = load_command_snapshot()
```

**价值：** 懒加载 + 全局单例 + 零依赖注入框架。

---

## 模式组合使用

```
用户输入
  ↓ 策略模式（QueryEngineConfig 决定行为）
QueryEnginePort (端口/适配器)
  ↓ 注册表模式（ExecutionRegistry 查找）
MirroredCommand (适配器模式)
  ↓ 观察者模式（stream_submit_message yield 事件）
  ↓ 单例模式（@lru_cache 加载快照）
结果输出
```

---

*相关笔记：[不可变数据与类型安全](./07-immutable-data.md) | [十大工程启示与实战案例](./13-engineering-insights.md)*
