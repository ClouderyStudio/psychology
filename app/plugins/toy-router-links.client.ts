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

  document.addEventListener(
    'click',
    (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const target = event.target as Element | null
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return

      const href = anchor.getAttribute('href') || ''
      if (!href.startsWith(base)) return

      let route = href === base ? '/' : `/${href.slice(base.length).replace(/\/+$/, '')}`
      if (!route.startsWith('/')) route = `/${route}`
      event.preventDefault()
      event.stopPropagation()
      void router.push(route).catch(() => {
        window.location.href = href
      })
    },
    true,
  )
})
