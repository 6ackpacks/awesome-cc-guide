---
layout: home

hero:
  name: Claude Code 架构解析
  text: 深入理解 AI 编程助手的工程设计
  tagline: 从 System Prompt 到 Agent Loop，全面剖析 Claude Code 的运行机制
  actions:
    - theme: brand
      text: 开始阅读
      link: /01-system-prompt
    - theme: alt
      text: 目录导航
      link: /00-index
    - theme: alt
      text: GitHub
      link: https://github.com/6ackpacks/awesome-cc-guide

features:
  - title: System Prompt 六大模块
    details: 身份定义、工具清单、行为规范、安全协议、输出风格、记忆指令
    link: /01-system-prompt
  - title: Agent Loop 核心循环
    details: while tool_use 驱动的自主执行循环，模型自己决定何时停止
    link: /03-agent-loop
  - title: 工具系统设计
    details: JSON Schema 定义、隐式优先级规则、MCP 扩展工具
    link: /02-tool-system
  - title: 三层权限模型
    details: Plan/Auto/Full-auto 三种模式，渐进信任，NEVER 红线规则
    link: /07-permission-security
  - title: 搭建自己的 Agent
    details: 从 10 行代码到完整 Agent 的渐进路径，附完整 Python 示例
    link: /13-build-your-agent
  - title: 7 大设计模式速查
    details: JSON Schema 约束、Agent Loop、渐进信任、项目记忆、工具优先、红线规则、并行执行
    link: /14-design-patterns
---
