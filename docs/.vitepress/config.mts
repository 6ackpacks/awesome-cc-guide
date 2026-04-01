import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Claude Code 架构解析',
  description: '基于 claw-code 项目的深度架构分析',
  lang: 'zh-CN',
  base: '/awesome-cc-guide/',
  lastUpdated: true,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
  ],

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '架构总览', link: '/01-five-layer-architecture' },
      {
        text: '关于',
        items: [
          { text: '数据来源', link: 'https://github.com/instructkr/claw-code' },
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
        text: '架构总览',
        items: [
          { text: '五层分层架构', link: '/01-five-layer-architecture' },
          { text: '启动引导流程', link: '/02-bootstrap-flow' },
        ],
      },
      {
        text: '核心系统',
        items: [
          { text: '提示词路由与查询引擎', link: '/03-prompt-routing' },
          { text: '工具系统生态', link: '/04-tool-ecosystem' },
          { text: '命令系统与注册表', link: '/05-command-registry' },
        ],
      },
      {
        text: '工程编排',
        items: [
          { text: '快照驱动移植模式', link: '/06-snapshot-driven-porting' },
          { text: '不可变数据与类型安全', link: '/07-immutable-data' },
          { text: '权限与安全体系', link: '/08-permission-security' },
        ],
      },
      {
        text: '状态管理',
        items: [
          { text: '三层会话存储', link: '/09-session-storage' },
          { text: '成本追踪与可观测性', link: '/10-cost-tracking' },
        ],
      },
      {
        text: '扩展与生态',
        items: [
          { text: '插件/钩子/技能三层扩展', link: '/11-plugin-hook-skill' },
          { text: '远程执行与桥接架构', link: '/12-remote-bridge' },
        ],
      },
      {
        text: '实践指南',
        items: [
          { text: '十大工程启示与实战案例', link: '/13-engineering-insights' },
          { text: '设计模式速查表', link: '/14-design-patterns' },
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
