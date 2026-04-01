---
layout: home

hero:
  name: Claude Code 架构解析
  text: 深入理解 AI 编程助手的工程设计
  tagline: 基于 claw-code 项目（Claude Code 的 Python 重写）的深度分析
  actions:
    - theme: brand
      text: 开始阅读
      link: /01-five-layer-architecture
    - theme: alt
      text: 目录导航
      link: /00-index
    - theme: alt
      text: GitHub
      link: https://github.com/6ackpacks/awesome-cc-guide

features:
  - title: 五层分层架构
    details: 从 CLI 到持久化的严格分层设计，单向依赖，关注点分离
    link: /01-five-layer-architecture
  - title: 922 个工具的管理哲学
    details: 四层工具架构 + 三维过滤机制，同一工具库适配完整产品谱系
    link: /04-tool-ecosystem
  - title: 安全即 DNA
    details: 权限过滤 + 门控初始化 + 权限推断，三重防线贯穿全链路
    link: /08-permission-security
  - title: 快照驱动移植
    details: 不翻译代码，只提取灵魂。JSON 快照作为新旧系统的契约
    link: /06-snapshot-driven-porting
  - title: 不可变数据设计
    details: 15+ 个 frozen dataclass，用不可变性换取安全性
    link: /07-immutable-data
  - title: 7 大设计模式实战
    details: 注册表、工厂方法、适配器、观察者、策略、端口/适配器、单例
    link: /14-design-patterns
---
