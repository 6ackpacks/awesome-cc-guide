# 工具系统生态

> 922 个工具通过四层分离架构管理：定义 → 注册 → 组装 → 执行

---

## 四层工具架构

### 第一层：Tool.py — 工具原子定义

```python
@dataclass(frozen=True)
class ToolDefinition:
    name: str
    purpose: str
```

**职责：** 工具的"名片"，不含执行逻辑。`frozen=True` 保证身份不可篡改。

---

### 第二层：tools.py — 工具注册表

从 `tools_snapshot.json` 加载 922 个工具元数据。

```python
@lru_cache(maxsize=1)
def load_tool_snapshot() -> tuple[PortingModule, ...]:
    raw_entries = json.loads(SNAPSHOT_PATH.read_text())
    return tuple(PortingModule(...) for entry in raw_entries)
```

**核心函数：**
| 函数 | 功能 |
|------|------|
| `get_tool(name)` | 按名称查找 |
| `get_tools(simple_mode, include_mcp, permission_context)` | 多维过滤查询 |
| `find_tools(query, limit)` | 模糊搜索 |
| `filter_tools_by_permission_context()` | 权限过滤 |
| `execute_tool(name, payload)` | 执行工具 |

---

### 第三层：tool_pool.py — 运行时工具池

```python
@dataclass(frozen=True)
class ToolPool:
    tools: tuple[PortingModule, ...]
    simple_mode: bool
    include_mcp: bool
```

**组装函数：** `assemble_tool_pool(simple_mode, include_mcp, permission_context)`

---

### 第四层：execution_registry.py — 统一执行接口

```python
@dataclass(frozen=True)
class MirroredTool:
    name: str
    source_hint: str
    def execute(self, payload: str) -> str: ...
```

---

## 三维过滤机制

```
922 个工具
    ↓ simple_mode=True → 仅保留 3 个
┌─────────────────────────┐
│ BashTool                │
│ FileReadTool            │
│ FileEditTool            │
└─────────────────────────┘
    ↓ include_mcp=False → 排除 MCP 工具
    ↓ permission_context → 黑名单过滤
最终可用工具集
```

**三个维度：**

| 维度 | 作用 | 场景 |
|------|------|------|
| simple_mode | 砍到 3 个基础工具 | 资源受限/初学者模式 |
| include_mcp | 排除外部服务工具 | 纯本地场景 |
| permission_context | 黑名单 + 前缀匹配 | 安全策略执行 |

**工程价值：** 同一个 922 工具库，适配从"极简命令行"到"全功能 IDE"的完整产品谱系，不需要为每个产品维护独立工具集。

---

## 关键工具分类

从快照数据推断的工具类型：

| 类别 | 示例工具 | 数量 |
|------|---------|------|
| 文件操作 | FileReadTool, FileEditTool, FileWriteTool | 多个 |
| 执行工具 | BashTool, PowerShellTool | 2+ |
| 搜索工具 | GlobTool, GrepTool | 2 |
| Agent 工具 | AgentTool | 1 |
| 任务工具 | TaskCreateTool, TaskUpdateTool, TaskListTool | 3 |
| MCP 工具 | MCPTool, ListMcpResourcesTool | 多个 |
| 网络工具 | WebFetchTool, WebSearchTool | 2 |
| LSP 工具 | LSPTool | 1 |
| 技能工具 | SkillTool | 1 |

---

## 通俗类比

- **Tool.py** = 商品标签（只有名字和用途）
- **tools.py** = 商品目录册（922 种工具的索引）
- **tool_pool.py** = 购物车（根据今天的活动挑选工具）
- **execution_registry.py** = 收银台（统一结账使用）

---

*相关笔记：[命令系统与注册表](./05-command-registry.md) | [权限与安全体系](./08-permission-security.md)*
