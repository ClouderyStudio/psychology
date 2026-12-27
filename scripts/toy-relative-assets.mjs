/**
 * B站 Toy 把每个版本放在 `/toy/<slug>/<toy-id>-v<version>/` 下，`/toy/<slug>/index.html`
 * 会落到该版本目录。Nuxt 默认用绝对前缀引用 `_nuxt/*`、`_payload.json`，会 404 到版本目录外。
 *
 * 这个脚本在 `nuxt generate` 之后把 HTML 里的资源/载荷改成相对路径，并在 Nuxt 启动前
 * 把 `app.baseURL` 改成当前版本目录，让 Vue Router 与 payload 请求都落在版本目录内。
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const root = resolve('.output/public')
let base = process.env.NUXT_APP_BASE_URL || '/toy/psychology/'
if (!base.startsWith('/')) base = `/${base}`
if (!base.endsWith('/')) base += '/'

const patch = `<script>window.__NUXT__=window.__NUXT__||{};window.__NUXT__.config=window.__NUXT__.config||{};window.__NUXT__.config.app=window.__NUXT__.config.app||{};window.__NUXT__.config.app.baseURL=(function(){var p=location.pathname;return p.slice(0,p.lastIndexOf("/")+1)})();</script>`

async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...await walk(path))
    else if (entry.name.endsWith('.html')) out.push(path)
  }
  return out
}

const files = await walk(root)
let rewritten = 0
for (const file of files) {
  let html = await readFile(file, 'utf8')
  const before = html
  html = html
    .replaceAll(`"${base}_nuxt/`, '"./_nuxt/')
    .replaceAll(`'${base}_nuxt/`, "'./_nuxt/")
    .replaceAll(`"${base}_payload.json`, '"./_payload.json')
    .replaceAll(`'${base}_payload.json`, "'./_payload.json")

  // 在 Nuxt 的 __NUXT__ 配置脚本之后插入 baseURL 修正：
  // module script 是 defer 的，这段内联脚本会先执行，读到当前版本目录。
  if (!html.includes('config.app.baseURL=(function()')) {
    html = html.replace(
      /(<script[^>]*>window\.__NUXT__=\{\};window\.__NUXT__\.config=[\s\S]*?<\/script>)/,
      `$1${patch}`,
    )
  }

  if (html !== before) {
    await writeFile(file, html, 'utf8')
    rewritten++
  }
}

console.log(`toy-relative-assets: ${rewritten}/${files.length} 个 HTML 已改为相对资源路径（base=${base}）`)
