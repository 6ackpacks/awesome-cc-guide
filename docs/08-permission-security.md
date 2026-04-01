# 权限与安全体系

> 安全不是附加层，而是架构的 DNA。三重防线：权限过滤 + 门控初始化 + 权限推断。

---

## 第一道防线：工具权限过滤

### ToolPermissionContext

```python
@dataclass(frozen=True)
class ToolPermissionContext:
    deny_names: frozenset[str]       # 精确黑名单
    deny_prefixes: tuple[str, ...]   # 前缀黑名单

    def blocks(self, tool_name: str) -> bool:
        lowered = tool_name.lower()
        return (
            lowered in self.deny_names or
            any(lowered.startswith(p) for p in self.deny_prefixes)
        )
```

**两种拒绝策略：**
| 策略 | 示例 | 场景 |
|------|------|------|
| 精确名称 | `deny_names={'bashtool'}` | 禁用特定危险工具 |
| 前缀匹配 | `deny_prefixes=('mcp__',)` | 批量禁用一类工具 |

**过滤时机：** 在工具加载阶段（`get_tools()`）就完成过滤，不等到执行时。

**通俗解释：** 机场安检在登机口拦人，不是等你上了飞机再检查。

---

## 第二道防线：门控初始化

```python
def run_deferred_init(trusted: bool) -> DeferredInitResult:
    enabled = bool(trusted)
    return DeferredInitResult(
        trusted=trusted,
        plugin_init=enabled,     # 插件加载
        skill_init=enabled,      # 技能加载
        mcp_prefetch=enabled,    # MCP 预取
        session_hooks=enabled,   # 会话钩子
    )
```

**核心逻辑：** `trusted=False` → 四个高权限子系统全部禁用。

**适用场景：**
- CI/CD 流水线（不信任）
- 沙箱测试环境（不信任）
- 用户首次运行未确认信任（不信任）
- 本地开发（信任）

---

## 第三道防线：运行时权限推断

```python
def _infer_permission_denials(self, matches: list[RoutedMatch]) -> list[PermissionDenial]:
    denials = []
    for match in matches:
        if match.kind == 'tool' and 'bash' in match.name.lower():
            denials.append(PermissionDenial(
                tool_name=match.name,
                reason='destructive shell execution remains gated'
            ))
    return denials
```

**示例：** Bash 工具在 Python 移植版中默认被门控，匹配到 bash 工具时自动附加权限拒绝。

---

## 权限数据流

```
工具快照加载 (tools.py)
    ↓ ToolPermissionContext 过滤
工具池组装 (tool_pool.py)
    ↓
路由匹配 (runtime.py)
    ↓ _infer_permission_denials()
查询引擎 (query_engine.py)
    ↓ permission_denials 记录到会话
持久化 (session_store.py)
    → 权限拒绝写入审计日志
```

**全链路覆盖：** 从加载 → 组装 → 匹配 → 执行 → 审计，权限检查贯穿每个环节。

---

## 安全设计原则

| 原则 | 实现 |
|------|------|
| 最小权限 | simple_mode 仅 3 个工具 |
| 纵深防御 | 三道独立防线 |
| 安全默认 | 新工具默认可用但可被黑名单拦截 |
| 不可变策略 | frozen ToolPermissionContext 不可篡改 |
| 可审计 | 所有权限拒绝记录到 HistoryLog |

---

*相关笔记：[启动引导流程](./02-bootstrap-flow.md) | [工具系统生态](./04-tool-ecosystem.md)*
