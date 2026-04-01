import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Claude Code 架构解析',
  description: '深入理解 AI 编程助手的工程设计',
  lang: 'zh-CN',
  base: '/awesome-cc-guide/',
  lastUpdated: true,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
  ],

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '开始阅读', link: '/01-system-prompt' },
      {
        text: '关于',
        items: [
          { text: 'GitHub', link: 'https://github.com/6ackpacks/awesome-cc-guide' },
        ],
      },
    ],

    sidebar: [
      {
        text: '导读',
        items: [
          { text: '目录与导航', link: '/00-index' },
        ],
      },
      {
        text: '核心架构',
        items: [
          { text: '系统提示词架构', link: '/01-system-prompt' },
          { text: '工具系统设计', link: '/02-tool-system' },
          { text: 'Agent Loop 循环机制', link: '/03-agent-loop' },
        ],
      },
      {
        text: '记忆与上下文',
        items: [
          { text: 'CLAUDE.md 项目记忆', link: '/04-claude-md' },
          { text: 'Memory 持久记忆系统', link: '/05-memory-system' },
          { text: '上下文管理与压缩', link: '/06-context-management' },
        ],
      },
      {
        text: '安全体系',
        items: [
          { text: '权限与安全模型', link: '/07-permission-security' },
          { text: '沙箱与执行安全', link: '/08-sandbox-security' },
        ],
      },
      {
        text: '扩展机制',
        items: [
          { text: 'Skills 技能系统', link: '/09-skills-system' },
          { text: 'Hooks 钩子系统', link: '/10-hooks-system' },
          { text: 'MCP 协议集成', link: '/11-mcp-integration' },
        ],
      },
      {
        text: '高级主题',
        items: [
          { text: '子代理与并行执行', link: '/12-sub-agents' },
          { text: '搭建自己的 Agent 指南', link: '/13-build-your-agent' },
          { text: '设计模式与最佳实践速查', link: '/14-design-patterns' },
        ],
      },
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/6ackpacks/awesome-cc-guide' },
    ],

    search: {
      provider: 'local',
    },

    outline: {
      level: [2, 3],
      label: '本页目录',
    },

    lastUpdated: {
      text: '最后更新',
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },

    footer: {
      message: '基于 CC BY-SA 4.0 协议发布',
      copyright: 'Copyright © 2026',
    },
  },
})
