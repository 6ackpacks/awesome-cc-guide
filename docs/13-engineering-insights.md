# 十大工程启示与实战案例

> 从 Claude Code 架构中提取的可复用模式，配合实际开发场景举例

---

## 1. 快照驱动移植 → 大型系统重构

**Claude Code 做法：** JSON 快照作为新旧系统契约，parity_audit 追踪进度。

**实战案例 — 微服务迁移：**
```python
# migration_manifest.json — 从单体应用导出的服务清单
[
  {"endpoint": "/api/users", "module": "UserService", "status": "migrated"},
  {"endpoint": "/api/orders", "module": "OrderService", "status": "pending"}
]

def audit_migration():
    endpoints = json.loads(Path("migration_manifest.json").read_text())
    migrated = [e for e in endpoints if e["status"] == "migrated"]
    return f"Progress: {len(migrated)}/{len(endpoints)}"
```

---

## 2. 分层架构 → 任何中大型项目

**Claude Code 做法：** CLI → Runtime → Registry → Support → Persistence，单向依赖。

**实战案例 — Web 后端：**
```python
# 路由层（只做分发）
@app.route("/api/orders", methods=["POST"])
def create_order_route():
    return order_service.create(request.json)

# 服务层（业务编排）
class OrderService:
    def create(self, data):
        validated = self.validator.validate(data)
        order = self.repository.save(Order(**validated))
        self.event_bus.publish(OrderCreatedEvent(order.id))
        return order.to_dict()

# 仓储层（数据访问）
class OrderRepository:
    def save(self, order): ...
```

---

## 3. 不可变数据 → 并发安全

**Claude Code 做法：** 15+ 个 frozen dataclass，天然线程安全。

**实战案例 — 配置管理：**
```python
@dataclass(frozen=True)
class AppConfig:
    database_url: str
    redis_url: str
    max_connections: int = 100

# 修改配置 → 创建新对象
def with_debug(config: AppConfig) -> AppConfig:
    return replace(config, debug=True)
```

---

## 4. LRU 缓存懒加载 → 配置/元数据管理

**Claude Code 做法：** `@lru_cache(maxsize=1)` 确保 JSON 只解析一次。

**实战案例 — 远程配置中心：**
```python
@lru_cache(maxsize=1)
def load_feature_flags() -> dict:
    return httpx.get("https://config-center/api/flags").json()

def is_feature_enabled(flag: str) -> bool:
    return load_feature_flags().get(flag, False)

# 需要刷新时
load_feature_flags.cache_clear()
```

---

## 5. 权限前置 → API 安全

**Claude Code 做法：** ToolPermissionContext 在工具加载阶段就过滤，不等到执行时。

**实战案例 — API 中间件：**
```python
@dataclass(frozen=True)
class ApiPermissionContext:
    allowed_endpoints: frozenset[str]
    denied_methods: frozenset[str] = frozenset()

    def blocks(self, method: str, path: str) -> bool:
        if method.upper() in self.denied_methods:
            return True
        return path not in self.allowed_endpoints
```

---

## 6. 三层会话存储 → 用户状态管理

**Claude Code 做法：** TranscriptStore(内存) → SessionStore(磁盘) → HistoryLog(审计)。

**实战案例 — 电商购物车：**
```python
# 第一层：Redis 缓存（实时）
cart_cache.add_item(user_id, item)

# 第二层：PostgreSQL（持久化）
cart_repo.save_cart(user_id, items)

# 第三层：审计日志（追溯）
audit_log.log_action(user_id, "add_item", item_sku)
```

---

## 7. 占位符模块 → 渐进式开发

**Claude Code 做法：** 29 个子系统先建包结构，后填充实现。

**实战案例 — 项目脚手架：**
```python
SUBSYSTEMS = [
    ("auth", "Authentication"),
    ("billing", "Payment management"),
    ("notifications", "Email, SMS, push"),
]

def scaffold_project(name):
    for subsystem, desc in SUBSYSTEMS:
        pkg = Path(name) / "src" / subsystem
        pkg.mkdir(parents=True)
        (pkg / "__init__.py").write_text(f'"""{desc} — not yet implemented."""\n')
```

---

## 8. 一致性审计 → 质量保障

**Claude Code 做法：** parity_audit.py 自动对比覆盖率，CI 中运行。

**实战案例 — API 版本兼容性：**
```python
def audit_api_parity(v1_spec, v2_spec):
    v1_paths = set(v1_spec["paths"].keys())
    v2_paths = set(v2_spec["paths"].keys())
    missing = v1_paths - v2_paths
    coverage = len(v2_paths & v1_paths) / len(v1_paths)
    return {"coverage": coverage, "missing": list(missing)}
# CI 中：coverage < 1.0 则失败
```

---

## 9. 门控初始化 → 安全启动

**Claude Code 做法：** trusted=False 时禁用插件/技能/MCP/钩子。

**实战案例 — 插件安全加载：**
```python
def init_plugins(trusted: bool, plugin_dir: Path):
    if not trusted:
        return {"loaded": [], "reason": "Untrusted environment"}

    loaded = []
    for path in plugin_dir.glob("*.py"):
        if verify_signature(path):
            importlib.import_module(path.stem)
            loaded.append(path.stem)
    return {"loaded": loaded}
```

---

## 10. 事件流架构 → 实时系统

**Claude Code 做法：** Generator yield 事件字典，实时推送处理进度。

**实战案例 — 文件处理进度：**
```python
def process_file(path: str):
    yield {"type": "start", "file": path}
    total = sum(1 for _ in open(path))

    processed = 0
    with open(path) as f:
        for line in f:
            transform(line)
            processed += 1
            if processed % 1000 == 0:
                yield {"type": "progress", "pct": processed/total*100}

    yield {"type": "complete", "total": processed}
```

---

## 总结三句话

> **用数据驱动移植，而非代码驱动翻译。**
> **用不可变性换取安全性。**
> **用分层和注册表实现解耦。**

---

*相关笔记：[设计模式速查表](./14-design-patterns.md) | [快照驱动移植模式](./06-snapshot-driven-porting.md)*
