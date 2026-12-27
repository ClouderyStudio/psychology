/**
 * Toy 环境的 AI 解读闸门：
 *  1. 三联解锁：当前登录用户对指定视频完成点赞 + 投币（≥1）+ 收藏；
 *  2. 每日次数：按「本机 + 当前 Toy 身份」计数，默认 3 次/天（NUXT_PUBLIC_AI_DAILY_LIMIT）。
 *
 * 普通站点（toyMode=false）不启用任何闸门，行为与原来一致。
 * 每日次数是浏览器本地计数，服务端仍有「8 次 / 300 秒 / IP」的硬限流。
 */
const DAILY_KEY = 'psychology-ai-daily'

interface TripleActions {
  liked: boolean
  coinCount: number
  favorited: boolean
}

interface ToySdk {
  getVideoUserActions?: (req: { videos: Array<{ bvid: string }> }) => Promise<{
    items?: Array<{ status?: string; liked?: boolean; coinCount?: number; favorited?: boolean }>
  }>
  navigate?: (req: { type: string; id: string }) => Promise<void>
  isSupport?: (ability: string) => Promise<boolean>
}

function todayKey(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function useToyAiGate() {
  const config = useRuntimeConfig()
  const toyMode = Boolean(config.public.toyMode)
  const bvid = String(config.public.toyUnlockBvid || '')
  const configuredLimit = Number(config.public.aiDailyLimit)
  const dailyLimit = Number.isFinite(configuredLimit) && configuredLimit >= 1 ? Math.floor(configuredLimit) : 3
  const toyAuth = useToyAuth()

  const unlocked = ref(!toyMode)
  const checking = ref(false)
  const checked = ref(false)
  const actions = ref<TripleActions | null>(null)
  const error = ref('')
  const dailyUsed = ref(0)

  const identity = () => toyAuth.profile.value?.toyOpenId || 'guest'

  const refreshDaily = () => {
    if (!import.meta.client) return
    try {
      const raw = localStorage.getItem(DAILY_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as { date?: string; user?: string; count?: number }
        if (saved.date === todayKey() && saved.user === identity()) {
          dailyUsed.value = Math.max(0, Number(saved.count) || 0)
          return
        }
      }
    } catch {
      // 存储损坏按新的一天处理
    }
    dailyUsed.value = 0
  }

  const recordUsage = (engine?: string) => {
    // 服务端本地兜底（engine=local）不消耗模型额度，也不占每日次数
    if (engine && engine !== 'llm') return
    dailyUsed.value += 1
    if (!import.meta.client) return
    try {
      localStorage.setItem(DAILY_KEY, JSON.stringify({ date: todayKey(), user: identity(), count: dailyUsed.value }))
    } catch {
      // 隐私模式下只在本页生效
    }
  }

  const remaining = computed(() => Math.max(0, dailyLimit - dailyUsed.value))

  const checkTriple = async (force = false): Promise<boolean> => {
    if (!toyMode) return true
    if (!import.meta.client) return false
    if (checking.value) return unlocked.value
    if (checked.value && !force) return unlocked.value

    const toy = (window as unknown as { toy?: ToySdk }).toy
    if (typeof toy?.getVideoUserActions !== 'function') {
      checked.value = true
      unlocked.value = false
      error.value = '当前环境不支持 B站 三连校验，请在 B站 App / 网页内打开。'
      return false
    }
    if (!bvid) {
      checked.value = true
      unlocked.value = false
      error.value = '未配置解锁视频，暂时无法校验三连。'
      return false
    }

    checking.value = true
    error.value = ''
    try {
      const res = await toy.getVideoUserActions({ videos: [{ bvid }] })
      const item = res?.items?.[0]
      if (!item || item.status !== 'ok') {
        unlocked.value = false
        actions.value = null
        error.value = '三连状态读取失败，请先登录 B站 后再试。'
        return false
      }
      actions.value = {
        liked: item.liked === true,
        coinCount: Number(item.coinCount) || 0,
        favorited: item.favorited === true,
      }
      unlocked.value = actions.value.liked && actions.value.coinCount >= 1 && actions.value.favorited
      if (!unlocked.value) error.value = '完成点赞、投币和收藏后点「刷新状态」解锁。'
      return unlocked.value
    } catch {
      unlocked.value = false
      error.value = '三连状态读取失败，请稍后再试。'
      return false
    } finally {
      checking.value = false
      checked.value = true
    }
  }

  const openUnlockVideo = async () => {
    const toy = (window as unknown as { toy?: ToySdk }).toy
    if (!bvid || typeof toy?.navigate !== 'function') {
      error.value = '当前环境无法打开解锁视频。'
      return
    }
    try {
      await toy.navigate({ type: 'video', id: bvid })
    } catch {
      error.value = '打开视频失败，请稍后再试。'
    }
  }

  const ensureAllowed = async (): Promise<{ ok: boolean; reason?: 'triple' | 'quota' }> => {
    if (!toyMode) return { ok: true }
    refreshDaily()
    if (remaining.value <= 0) return { ok: false, reason: 'quota' }
    const ok = await checkTriple(true)
    if (!ok) return { ok: false, reason: 'triple' }
    return { ok: true }
  }

  return {
    toyMode,
    bvid,
    dailyLimit,
    dailyUsed,
    remaining,
    unlocked,
    checking,
    checked,
    actions,
    error,
    refreshDaily,
    recordUsage,
    checkTriple,
    openUnlockVideo,
    ensureAllowed,
  }
}
