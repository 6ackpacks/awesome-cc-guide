# Claude Code 架构解析

> 基于 [claw-code](https://github.com/instructkr/claw-code) 项目（Claude Code 的 Python 重写）的深度架构分析。

原始项目：1902 个 TypeScript 文件 → Python 清洁室重写。本系列从架构设计、工程模式、安全体系等维度，深入剖析 Claude Code 的内部实现。

## 在线阅读

<!-- 部署后替换为实际地址 -->
访问文档站点：https://6ackpacks.github.io/awesome-cc-guide/

## 内容目录

| 章节 | 主题 |
|------|------|
| 00 | 目录与导航 |
| 01 | 五层分层架构 |
| 02 | 启动引导流程 |
| 03 | 提示词路由与查询引擎 |
| 04 | 工具系统生态 |
| 05 | 命令系统与注册表 |
| 06 | 快照驱动移植模式 |
| 07 | 不可变数据与类型安全 |
| 08 | 权限与安全体系 |
| 09 | 三层会话存储 |
| 10 | 成本追踪与可观测性 |
| 11 | 插件/钩子/技能三层扩展 |
| 12 | 远程执行与桥接架构 |
| 13 | 十大工程启示与实战案例 |
| 14 | 设计模式速查表 |

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run docs:dev

# 构建静态站点
npm run docs:build
```

## 许可证

本项目采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 协议。

## 数据来源

- 分析基于 [claw-code](https://github.com/instructkr/claw-code) 开源项目
- Claude Code 是 [Anthropic](https://www.anthropic.com/) 的产品
