/**
 * B站 Toy 的玩家输入内容检测（SDK-checkInputSafety）。
 *
 * Toy 审核要求：作品含玩家输入的文本（如结果页备注）时必须接入该能力，或改开访问者水印。
 * SDK 由 `nuxt.config.ts` 在 Toy 构建时注入；非 B站环境（本地开发、普通站点）不会调用。
 */
export type ToyInputSafetyStatus = 'ok' | 'rejected' | 'unavailable'

export interface ToyInputSafetyResult {
  passed: boolean
  status: ToyInputSafetyStatus
}

interface ToySdk {
  checkInputSafety?: (req: { text: string; scene?: string }) => Promise<{ passed?: boolean; status?: string }>
}

export async function checkToyInputSafety(text: string, scene: string): Promise<ToyInputSafetyResult> {
  if (!import.meta.client || !text.trim()) return { passed: true, status: 'ok' }

  const toy = (window as unknown as { toy?: ToySdk }).toy
  if (!toy?.checkInputSafety) return { passed: false, status: 'unavailable' }

  try {
    const res = await toy.checkInputSafety({ text, scene })
    const status: ToyInputSafetyStatus =
      res?.status === 'rejected' || res?.status === 'unavailable' ? res.status : 'ok'
    // 只有明确通过才算通过：unavailable 表示检测没跑成，不能当作通过
    return { passed: res?.passed === true && status === 'ok', status }
  } catch {
    return { passed: false, status: 'unavailable' }
  }
}
