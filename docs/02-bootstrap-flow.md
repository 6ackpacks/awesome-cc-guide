# 启动引导流程

> Bootstrap Graph 定义了系统从冷启动到可用状态的七个阶段

---

## 七阶段启动流程

```
阶段 1: top-level prefetch side effects
   ↓  预取 MDM、密钥链、项目扫描
阶段 2: warning handler and environment guards
   ↓  设置警告处理器和环境保护
阶段 3: CLI parser and pre-action trust gate
   ↓  解析参数 + 判断信任模式
阶段 4: setup() + commands/agents parallel load
   ↓  并行加载命令和代理
阶段 5: deferred init after trust
   ↓  信任门控后的延迟初始化
阶段 6: mode routing
   ↓  选择 local/remote/ssh/teleport 等模式
阶段 7: query engine submit loop
   ↓  进入主消息处理循环
```

---

## 各阶段详解

### 阶段 1：预取副作用

**做了什么：**
- `start_mdm_raw_read()` — MDM 元数据预读
- `start_keychain_prefetch()` — 凭证预加载
- `start_project_scan(root)` — 项目结构扫描

**设计意图：** 在用户交互前预加载常用资源，减少首次调用延迟。

**通俗解释：** 餐厅还没开门，厨房已经备好了水、餐具和常用食材。

---

### 阶段 2：环境守护

检查运行时环境，设置错误处理器。确保在异常情况下有优雅的降级方案。

---

### 阶段 3：信任门控

```python
# 解析 CLI 参数
args = build_parser().parse_args(argv)
# 判断是否信任模式
trusted = True  # 本地开发默认信任
```

**关键决策：** trusted 标志决定阶段 5 中哪些子系统会被加载。

---

### 阶段 4：并行加载

```python
setup = run_setup(cwd=Path.cwd(), trusted=trusted)
commands = load_command_snapshot()  # 207 个命令
tools = load_tool_snapshot()        # 184+ 个工具
```

使用 `@lru_cache` 确保快照只解析一次。

---

### 阶段 5：门控延迟初始化

```python
def run_deferred_init(trusted: bool) -> DeferredInitResult:
    enabled = bool(trusted)
    return DeferredInitResult(
        trusted=trusted,
        plugin_init=enabled,     # 插件
        skill_init=enabled,      # 技能
        mcp_prefetch=enabled,    # MCP
        session_hooks=enabled,   # 会话钩子
    )
```

**核心逻辑：** `trusted=False` 时，四个高权限模块全部禁用。

---

### 阶段 6：模式路由

支持 6 种运行时模式：
1. **local** — 本地执行
2. **remote** — 远程控制
3. **ssh** — SSH 代理
4. **teleport** — Teleport 企业零信任
5. **direct-connect** — 点对点直连
6. **deep-link** — IDE 集成

---

### 阶段 7：查询引擎循环

```python
engine = QueryEnginePort.from_workspace(manifest, config)
result = engine.submit_message(prompt, commands, tools, denials)
```

进入主消息处理循环，直到 `max_turns` 或 `stop_reason != 'completed'`。

---

## 完整启动调用链

```
main.py → build_parser() + parse_args()
  ├─ build_port_context()        → PortContext
  ├─ run_setup(trusted=True)     → SetupReport
  │   ├─ start_mdm_raw_read()
  │   ├─ start_keychain_prefetch()
  │   ├─ start_project_scan()
  │   └─ run_deferred_init()
  ├─ build_system_init_message() → 初始化消息
  ├─ route_prompt(prompt)        → [RoutedMatch, ...]
  ├─ build_execution_registry()  → ExecutionRegistry
  ├─ execute commands/tools
  ├─ submit_message()            → TurnResult
  └─ persist_session()           → .port_sessions/*.json
```

---

*相关笔记：[五层分层架构](./01-five-layer-architecture.md) | [权限与安全体系](./08-permission-security.md)*
