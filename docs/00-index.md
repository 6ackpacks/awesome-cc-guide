# Claude Code 架构解析 - 知识体系导航

> 基于 claw-code 项目（Claude Code 的 Python 重写）的深度分析
> 原始项目：1902 个 TypeScript 文件 → Python 清洁室重写

---

## 知识笔记索引

### 架构总览
- [五层分层架构](./01-five-layer-architecture.md) — 从 CLI 到持久化的完整分层设计
- [启动引导流程](./02-bootstrap-flow.md) — 七阶段 Bootstrap 流程详解

### 核心系统
- [提示词路由与查询引擎](./03-prompt-routing.md) — 查询三层结构与路由匹配算法
- [工具系统生态](./04-tool-ecosystem.md) — 922 个工具的四层管理哲学
- [命令系统与注册表](./05-command-registry.md) — 命令图、执行注册表、统一调度

### 工程编排
- [快照驱动移植模式](./06-snapshot-driven-porting.md) — JSON 快照作为新旧系统契约
- [不可变数据与类型安全](./07-immutable-data.md) — frozen dataclass 设计哲学
- [权限与安全体系](./08-permission-security.md) — 门控初始化、权限前置、三层过滤

### 状态管理
- [三层会话存储](./09-session-storage.md) — TranscriptStore / SessionStore / HistoryLog
- [成本追踪与可观测性](./10-cost-tracking.md) — CostTracker、事件流、审计日志

### 扩展与生态
- [插件/钩子/技能三层扩展](./11-plugin-hook-skill.md) — Plugins / Hooks / Skills 体系
- [远程执行与桥接架构](./12-remote-bridge.md) — 五种运行时模式与 Bridge 层

### 实践指南
- [十大工程启示与实战案例](./13-engineering-insights.md) — 可复用到实际开发的模式
- [设计模式速查表](./14-design-patterns.md) — 项目中使用的 7 大设计模式

---

## 关键概念速查

| 概念 | 所在笔记 | 一句话解释 |
|------|---------|-----------|
| 快照驱动移植 | [第 06 章](./06-snapshot-driven-porting.md) | 不翻译代码，用 JSON 快照捕获元数据再重建 |
| frozen dataclass | [第 07 章](./07-immutable-data.md) | 不可变数据结构，天然线程安全 |
| 门控初始化 | [第 08 章](./08-permission-security.md) | 非信任环境自动禁用高权限模块 |
| 三维过滤 | [第 04 章](./04-tool-ecosystem.md) | simple_mode → MCP → 权限，动态裁剪工具集 |
| 事件流 | [第 10 章](./10-cost-tracking.md) | Generator yield 事件字典，实时推送 |
| 一致性审计 | [第 06 章](./06-snapshot-driven-porting.md) | parity_audit.py 自动对比移植进度 |
| 占位符模块 | [第 06 章](./06-snapshot-driven-porting.md) | 先建包结构后填充实现，渐进式开发 |

---

*数据来源：https://github.com/instructkr/claw-code*
