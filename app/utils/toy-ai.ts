/**
 * Toy 托管 AI（`toy.llmChat`）。
 *
 * 发布平台里给 Toy 配好大模型 API Key 后，页面可以直接让平台转发模型请求，
 * 前端拿不到 Key，也不需要跨域请求 ClouderyApi。普通站点不走这里。
 */
import type { AiAnalysisRequest } from '~/utils/ai-analysis'

export interface ToyLlmMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ToyLlmResult {
  content: string
  finishReason?: string
}

interface ToySdk {
  llmChat?: (req: {
    messages: ToyLlmMessage[]
    maxTokens?: number
    temperature?: number
  }) => Promise<ToyLlmResult>
}

export function buildToyAiMessages(req: AiAnalysisRequest): ToyLlmMessage[] {
  const system = [
    '你是「心灵驿站」的心理测评结果解读助手。',
    '请根据给定的量表结果写一段中文解读，要求：',
    '1. 只作自我了解参考，不做医学诊断，不使用「确诊 / 患病」等表述；',
    '2. 类型 / 特质型量表（如 MBTI、气质、EPQ、16PF）不要把分数高低当成严重程度，重在偏好与倾向；',
    '3. 筛查 / 症状型量表可结合总分、等级与突出维度说明程度，并给出可执行的建议；',
    '4. 若 risk=true，先提醒寻求专业帮助或拨打危机热线；',
    '5. 输出 3-5 段编号（1. 2. 3.），不要 Markdown 标题、表格或代码块，总字数 600 字以内。',
  ].join('\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: `量表结果（JSON）：\n${JSON.stringify(req)}` },
  ]
}

export async function toyLlmChat(messages: ToyLlmMessage[]): Promise<ToyLlmResult> {
  if (!import.meta.client) throw new Error('Toy AI 只能在浏览器内调用')
  const toy = (window as unknown as { toy?: ToySdk }).toy
  if (typeof toy?.llmChat !== 'function') throw new Error('当前环境不支持 Toy 托管 AI')

  const res = await toy.llmChat({ messages, maxTokens: 1200, temperature: 0.6 })
  const content = typeof res?.content === 'string' ? res.content.trim() : ''
  if (!content) throw new Error('Toy AI 返回为空')
  return { content, finishReason: res?.finishReason }
}
