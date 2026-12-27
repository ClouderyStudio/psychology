/**
 * Toy 托管不会把 `/toy/<slug>/*` 回退到 index.html：直接点 <NuxtLink> 会整页加载并落到
 * B站 404 页。这里在 Toy 模式下于捕获阶段接管站内链接，改用 Vue Router 的 push，
 * 保持单页导航；外链/新窗口/下载链接不拦。
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  if (!config.public.toyMode) return

  const base = String(config.app.baseURL || '/')
  const router = nuxtApp.$router

  /** 把任意站内链接换算成路由路径：兼容带版本目录 / 带 /toy/<slug>/ / 相对写法 */
  const toRoute = (href: string): string | null => {
    let path: string
    try {
      const url = new URL(href, window.location.href)
      if (url.origin !== window.location.origin) return null
      path = url.pathname
    } catch {
      return null
    }

    const siteBase = window.location.pathname.match(/^\/toy\/[^/]+\//)?.[0] || ''
    const bases = [base, siteBase].filter(Boolean).sort((a, b) => b.length - a.length)
    for (const prefix of bases) {
      if (path.startsWith(prefix)) {
        path = `/${path.slice(prefix.length)}`
        break
      }
    }
    // href 可能已经是相对站内路径（如 toy/psychology/about），解析后需再剥一次站前缀
    const site = path.match(/^\/toy\/[^/]+\/(.*)$/)
    if (site) path = `/${site[1]}`
    return path === '/' ? '/' : path.replace(/\/+$/, '') || '/'
  }

  document.addEventListener(
    'click',
    (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const target = event.target as Element | null
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return

      const href = anchor.getAttribute('href') || ''
      const route = toRoute(href)
      if (!route) return
      event.preventDefault()
      event.stopPropagation()
      void router.push(route).catch(() => {
        window.location.href = href
      })
    },
    true,
  )
})
