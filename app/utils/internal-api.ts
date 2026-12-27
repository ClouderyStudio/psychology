/**
 * 「本站 API」地址解析：`/api/tests/*`、`/api/submit`、`/api/internal/auth`。
 *
 * 这些接口由本项目的 Nitro 服务端提供。默认返回空基址，即同源相对路径，线上/开发行为不变；
 * 当页面被托管到没有 Nitro 的纯静态环境（例如 B站 Toy）时，用
 * `NUXT_PUBLIC_INTERNAL_API_BASE=https://pt.cldery.com` 在构建时指向仍在运行的站点，
 * 跨域由服务端 `server/middleware/cors.ts` 放行。
 */
export function useInternalApiBase(): string {
  const config = useRuntimeConfig()
  const base = (config.public as Record<string, unknown>).internalApiBase
  return typeof base === 'string' ? base.replace(/\/+$/, '') : ''
}

/** 返回 path → `${internalApiBase}${path}` 的解析函数，path 以 `/api/` 开头。 */
export function useInternalApi(): (path: string) => string {
  const base = useInternalApiBase()
  return (path: string) => `${base}${path}`
}
