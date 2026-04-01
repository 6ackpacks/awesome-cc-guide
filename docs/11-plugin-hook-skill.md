# 插件/钩子/技能三层扩展

> 三层扩展体系为不同层级的开发者提供不同的扩展入口

---

## 扩展体系全景

```
┌────────────────────────────────────────┐
│ Skills (20 个模块) — 最高层            │
│ 高级工作流封装：batch, debug, loop,    │
│ simplify, verify, remember...          │
│ 面向：应用开发者                        │
└────────────────────┬───────────────────┘
                     ↓
┌────────────────────────────────────────┐
│ Hooks (104 个模块) — 中间层            │
│ 生命周期扩展点：通知/权限/UI渲染       │
│ React Hooks 风格命名 (use*)           │
│ 面向：平台开发者                        │
└────────────────────┬───────────────────┘
                     ↓
┌────────────────────────────────────────┐
│ Plugins (2 个模块) — 最底层            │
│ builtinPlugins + bundled               │
│ 极简设计，避免插件爆炸                  │
│ 面向：核心开发者                        │
└────────────────────────────────────────┘
```

---

## Plugins（2 个模块）

**故意极简的设计：**
- `builtinPlugins.ts` — 内置插件，随主程序编译
- `bundled/index.ts` — 捆绑插件，随安装包分发

**为什么只有 2 个？** 避免"插件爆炸"。过度依赖插件架构会导致版本兼容性噩梦。大部分扩展能力放在 Hooks 和 Skills 层。

---

## Hooks（104 个模块）

### 三大类别

**通知类 Hooks（15+）：**
- `useAutoModeUnavailableNotification`
- `useFastModeNotification`
- `useLspInitializationNotification`
- `useMcpConnectivityStatus`
- `useRateLimitWarningNotification`

**权限类 Hooks（4+）：**
- `PermissionContext`
- `coordinatorHandler`
- `interactiveHandler`
- `swarmWorkerHandler`

**UI 渲染类 Hooks：**
- `renderPlaceholder`
- 各种界面组件渲染钩子

### 设计理念

采用**面向切面编程（AOP）**思路：
- 核心逻辑保持简洁
- 横切关注点（通知、权限、渲染）通过 Hooks 注入
- 104 个扩展点 = 几乎每个关键执行节点都有钩子

---

## Skills（20 个模块）

| 技能 | 功能 |
|------|------|
| `batch` | 批量处理 |
| `claudeApi` | Claude API 集成 |
| `debug` | 调试模式 |
| `loop` | 循环执行 |
| `simplify` | 代码简化 |
| `skillify` | 技能创建 |
| `remember` | 记忆管理 |
| `verify` | 验证模式 |

**Skills vs Tools 的区别：**
- Tool = 单一操作（如"读文件"）
- Skill = 完整工作流（如"代码审查" = 读代码 + 分析问题 + 生成报告）

---

## 通俗类比

| 扩展层 | 类比 | 说明 |
|--------|------|------|
| Plugins | 承重墙 | 数量少但是基础结构 |
| Hooks | 水电管线 | 104 个接入点遍布系统 |
| Skills | 精装套餐 | 一整套解决方案 |

---

## 服务层生态（130 个模块）

从快照推断的原始服务架构：

| 服务 | 职责 |
|------|------|
| AgentSummary | 多代理协作摘要 |
| MagicDocs | 自动文档生成 |
| SessionMemory | 上下文保持 |
| PromptSuggestion | 智能建议 |
| Analytics | Datadog 集成监控 |
| API Client | Claude API 通信 |

---

*相关笔记：[工具系统生态](./04-tool-ecosystem.md) | [远程执行与桥接架构](./12-remote-bridge.md)*
