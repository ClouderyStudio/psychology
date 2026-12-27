import tailwindcss from '@tailwindcss/vite'

// B站 Toy 构建：只保留纯前端可用的页面，去掉带站外跳转 / 依赖登录态的页面与入口。
const toyMode = process.env.NUXT_PUBLIC_TOY_MODE === '1'

export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: ['@pinia/nuxt'],

  css: ['~/assets/css/tailwind.css'],

  app: {
    head: {
      // 默认简体；繁体由 useHanVariant 在客户端改成 zh-Hant-TW / zh-Hant-HK
      htmlAttrs: { lang: 'zh-Hans' },
      script: [
        {
          // 首屏内联脚本：在首次绘制前从 localStorage 恢复主题、字号、字体、字重、字形与无障碍偏好，
          // 避免刷新时先亮后暗、先小后大、先默认字体再换字体、先细后粗、先简体再繁体的闪烁
          // （hydration 后由 useTheme / useFontScale / useFontFamily / useFontWeight / useHanVariant / useA11yPrefs 接管）。
          // 注意：这里的 storage key 必须与六个 composable 保持一致。
          // 字形的文本替换要等挂载后才能做（否则破坏 hydration），此处只负责提前切字体栈与 lang。
          innerHTML: [
            '(function(){try{',
            'var d=document.documentElement;',
            "var t=localStorage.getItem('psychology-theme');",
            "var a=localStorage.getItem('psychology-theme-accent');",
            "var f=localStorage.getItem('psychology-font-scale');",
            "var ff=localStorage.getItem('psychology-font-family');",
            "var fw=localStorage.getItem('psychology-font-weight');",
            "var hv=localStorage.getItem('psychology-variant');",
            "var rm=localStorage.getItem('psychology-reduced-motion');",
            "var dark=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);",
            "d.setAttribute('data-theme',dark?'dark':'light');",
            "d.setAttribute('data-accent',a||'default');",
            "d.setAttribute('data-font-scale',(f==='large'||f==='xlarge')?f:'normal');",
            "d.setAttribute('data-font-family',(ff==='sans'||ff==='serif'||ff==='kai')?ff:'default');",
            "d.setAttribute('data-font-weight',fw==='bold'?'bold':'normal');",
            // 取值必须与 composables/useHanVariant.ts 的 hanVariantOptions 保持一致
            "d.setAttribute('data-variant',(hv==='hant-tw'||hv==='hant-hk')?'hant':'hans');",
            "d.lang=hv==='hant-tw'?'zh-Hant-TW':(hv==='hant-hk'?'zh-Hant-HK':'zh-Hans');",
            // 与 composables/useA11yPrefs.ts 的 A11Y_MOTION_KEY 保持一致
            "d.setAttribute('data-reduced-motion',(rm==='reduce'||rm==='no-preference')?rm:'auto');",
            '}catch(e){}})();',
          ].join(''),
          tagPriority: 'critical',
        },
        // Toy 构建注入 B站 Toy SDK：玩家输入内容检测（结果页备注）依赖它
        ...(toyMode ? [{ src: '//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js' }] : []),
      ],
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  // 纯静态内容页在构建期预渲染成 HTML：爬虫拿到的是完整静态文档，
  // 不依赖运行时 SSR，也不受接口抖动影响（量表目录页只读本地量表清单）。
  routeRules: {
    '/': { prerender: true },
    '/scales': { prerender: true },
    '/about': { prerender: true },
    '/resources': { prerender: true },
    '/privacy': { prerender: true },
  },

  hooks: {
    // Toy 审核不允许站外跳转：关于/资源/隐私页含外链，登录/后台/内部测试依赖外部身份服务，
    // 这些页面在 Toy 包里直接不生成，导航入口由 NavBar / Footer 的 toyMode 一并隐藏。
    'pages:extend'(pages) {
      if (!toyMode) return
      // 关于/资源/隐私页保留，但页面内的站外链接在 Toy 模式下改为纯文本；
      // 登录/账号/后台/内部测试依赖外部身份服务与站外跳转，Toy 包不生成。
      const removed = ['/login', '/account', '/admin', '/exam']
      for (let i = pages.length - 1; i >= 0; i--) {
        const path = pages[i]?.path || ''
        if (removed.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
          pages.splice(i, 1)
        }
      }
    },
  },

  runtimeConfig: {
    // 本站 /api/* 的 CORS 来源白名单（逗号分隔，可用 * 通配）。默认只放行 B站 Toy 来源。
    corsAllowedOrigins: process.env.NUXT_CORS_ALLOWED_ORIGINS || 'https://www.bilibili.com',
    public: {
      // Toy 构建标记：隐藏外链页面入口、关闭云同步询问登录态
      toyMode,
      // Toy 三联解锁的目标视频（默认用心灵驿站介绍视频），以及每日 AI 解读次数
      toyUnlockBvid: process.env.NUXT_PUBLIC_TOY_UNLOCK_BVID || 'BV1yuY96rEnz',
      aiDailyLimit: Number(process.env.NUXT_PUBLIC_AI_DAILY_LIMIT || '3'),
      // Toy 内优先用平台托管 AI（toy.llmChat）；设为 0 可退回 ClouderyApi
      toyAiHosted: process.env.NUXT_PUBLIC_TOY_AI_HOSTED !== '0',
      // 本站 /api/*（题库、评分、内部测试鉴权）的基址。默认空 = 同源；
      // 纯静态 Toy 构建时设为仍在运行的站点，如 https://pt.cldery.com
      internalApiBase: process.env.NUXT_PUBLIC_INTERNAL_API_BASE || '',
      // SEO 用站点公开地址（canonical / og:url / sitemap 拼接）；换域名时设这个环境变量
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://pt.cldery.com',
      clouderyApiBase: process.env.NUXT_PUBLIC_CLOUDERY_API_BASE || 'https://localhost:7288',
    },
  },

  compatibilityDate: '2025-07-15'
})
