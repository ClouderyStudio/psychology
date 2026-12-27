/**
 * Toy 环境的「登录」：使用 B站 Toy SDK 的 `toy.getUserProfile()`。
 *
 * 它只返回昵称、头像和当前 Toy 内的稳定假名（toyOpenId），不提供 UID / 登录令牌，
 * 因此只能用于 Toy 内的身份展示与本地记录关联；云同步仍需要云术身份中心，Toy 下保持关闭。
 * 普通站点不调用这里，仍走 useAuth()（云术身份中心）。
 */
export interface ToyProfile {
  nickname: string
  avatar: string
  /** 仅当前 Toy 内稳定，不要写日志或用于跨 Toy 识别 */
  toyOpenId?: string
}

const TOY_PROFILE_KEY = 'psychology-toy-profile'

interface ToySdk {
  getUserProfile?: () => Promise<{ avatar?: string; nickname?: string; toyOpenId?: string }>
}

function readStoredProfile(): ToyProfile | null {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(TOY_PROFILE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ToyProfile>
    if (!parsed?.nickname) return null
    return {
      nickname: String(parsed.nickname),
      avatar: typeof parsed.avatar === 'string' ? parsed.avatar : '',
      ...(typeof parsed.toyOpenId === 'string' && parsed.toyOpenId ? { toyOpenId: parsed.toyOpenId } : {}),
    }
  } catch {
    return null
  }
}

export function useToyAuth() {
  const profile = useState<ToyProfile | null>('toy:profile', () => readStoredProfile())
  const isToyAuthed = computed(() => !!profile.value?.nickname)

  /** 当前环境是否提供 B站 Toy 身份能力（SDK 注入成功才算） */
  const isToySdkAvailable = () => {
    if (!import.meta.client) return false
    const toy = (window as unknown as { toy?: ToySdk }).toy
    return typeof toy?.getUserProfile === 'function'
  }

  const login = async (): Promise<ToyProfile> => {
    if (!import.meta.client) throw new Error('Toy 登录只能在浏览器内进行')
    const toy = (window as unknown as { toy?: ToySdk }).toy
    if (typeof toy?.getUserProfile !== 'function') throw new Error('当前环境没有 B站 Toy SDK')

    const res = await toy.getUserProfile()
    if (!res?.nickname) throw new Error('未获取到 B站 昵称')

    const next: ToyProfile = {
      nickname: String(res.nickname),
      avatar: typeof res.avatar === 'string' ? res.avatar : '',
      ...(typeof res.toyOpenId === 'string' && res.toyOpenId ? { toyOpenId: res.toyOpenId } : {}),
    }
    profile.value = next
    try {
      localStorage.setItem(TOY_PROFILE_KEY, JSON.stringify(next))
    } catch {
      // 隐私模式 / 配额满：本次仍可用，只是刷新后要重新授权
    }
    return next
  }

  const logout = () => {
    profile.value = null
    if (!import.meta.client) return
    try {
      localStorage.removeItem(TOY_PROFILE_KEY)
    } catch {
      // 忽略存储异常
    }
  }

  return { profile, isToyAuthed, isToySdkAvailable, login, logout }
}
