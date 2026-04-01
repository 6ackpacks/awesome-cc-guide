# 命令系统与注册表

> 207 个命令通过快照加载、图分类、统一注册表实现管理

---

## 命令数据流

```
commands_snapshot.json (207 条)
    ↓ load_command_snapshot() + @lru_cache
PORTED_COMMANDS: tuple[PortingModule, ...]
    ↓ build_command_graph()
CommandGraph (builtins / plugin_like / skill_like)
    ↓ build_execution_registry()
ExecutionRegistry (统一执行接口)
```

---

## 命令快照结构

```json
{
  "name": "add-dir",
  "source_hint": "commands/add-dir/add-dir.tsx",
  "responsibility": "Command module mirrored from archived TypeScript path ..."
}
```

每条命令记录三个字段：名称、源文件路径提示、职责描述。

---

## 命令图分类 (CommandGraph)

```python
@dataclass(frozen=True)
class CommandGraph:
    builtins: tuple[PortingModule, ...]      # 内置命令
    plugin_like: tuple[PortingModule, ...]   # 插件类命令
    skill_like: tuple[PortingModule, ...]    # 技能类命令
```

**分类逻辑：**
- **内置**：source_hint 不含 'plugin' 和 'skills'
- **插件类**：source_hint 包含 'plugin'
- **技能类**：source_hint 包含 'skills'

---

## 执行注册表 (ExecutionRegistry)

```python
@dataclass(frozen=True)
class ExecutionRegistry:
    commands: tuple[MirroredCommand, ...]
    tools: tuple[MirroredTool, ...]

    def command(self, name: str) -> MirroredCommand | None: ...
    def tool(self, name: str) -> MirroredTool | None: ...
```

**MirroredCommand 适配器：**
```python
@dataclass(frozen=True)
class MirroredCommand:
    name: str
    source_hint: str

    def execute(self, prompt: str) -> str:
        return execute_command(self.name, prompt).message
```

**设计价值：**
- 调用方只需 `registry.command('parity-audit').execute(prompt)`
- 不关心命令的具体实现细节
- 统一接口 = 万能遥控器

---

## 命令查询 API

| 函数 | 功能 |
|------|------|
| `get_command(name)` | 精确查找 |
| `get_commands(include_plugin, include_skill)` | 过滤查询 |
| `find_commands(query, limit)` | 模糊搜索 |
| `built_in_command_names()` | 返回内建命令名称集合 |
| `execute_command(name, prompt)` | 执行命令 |

---

*相关笔记：[工具系统生态](./04-tool-ecosystem.md) | [提示词路由与查询引擎](./03-prompt-routing.md)*
