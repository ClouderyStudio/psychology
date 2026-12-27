/**
 * 本站 `/api/*` 的跨域放行。
 *
 * 纯静态页面（B站 Toy，来源 https://www.bilibili.com）需要直接调用本站仍在运行的
 * Nitro 接口（题库、评分）。默认只放行 B站 Toy 来源；可用环境变量
 * `NUXT_CORS_ALLOWED_ORIGINS` 覆盖，逗号分隔，支持 `*` 通配（如 `https://*.cloudery.cn`）。
 * 不发送 `Access-Control-Allow-Credentials`，跨站请求不会携带本站登录态。
 */
const ALLOWED_METHODS = 'GET,POST,OPTIONS'
const ALLOWED_HEADERS = 'Content-Type'
// 页面本身在 www.bilibili.com，但 Toy 内容跑在 www.bilibilitoy.com 的 iframe 里，
// 请求的 Origin 是后者。这两个来源是 Toy 运行所必需的，始终放行；
// NUXT_CORS_ALLOWED_ORIGINS 只用于追加其它来源。
const REQUIRED_ALLOWED_ORIGINS = ['https://www.bilibili.com', 'https://www.bilibilitoy.com']

/** 把 `https://*.cloudery.cn` 这类模式转成匹配 Origin 的正则。 */
function originMatches(origin: string, pattern: string): boolean {
  if (pattern === '*') return true
  if (!pattern.includes('*')) return origin.toLowerCase() === pattern.toLowerCase()
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${escaped}$`, 'i').test(origin)
}

export default defineEventHandler((event) => {
  const path = event.path.split('?')[0] || ''
  if (!path.startsWith('/api/')) return

  // 无论是否放行都要声明按 Origin 区分缓存，避免 CDN 把无 CORS 头的响应缓存给被放行的来源
  appendResponseHeader(event, 'Vary', 'Origin')

  const origin = getRequestHeader(event, 'origin')
  if (!origin) return

  const configured = String(useRuntimeConfig(event).corsAllowedOrigins || '')
  const patterns = [...REQUIRED_ALLOWED_ORIGINS, ...configured.split(',')]
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  if (!patterns.some((pattern) => originMatches(origin, pattern))) return

  setResponseHeaders(event, {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Max-Age': '86400',
  })

  // 预检直接 204，不进入具体接口（原先 OPTIONS 会落到 404）
  if (event.method === 'OPTIONS') {
    event.node.res.statusCode = 204
    return ''
  }
})
