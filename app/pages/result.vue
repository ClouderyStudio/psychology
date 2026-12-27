<template>
  <div class="min-h-screen py-12" style="background-color: var(--bg);">
    <div class="container mx-auto px-4" :class="isMBTI || isSeven || isPsyAge || isMultidim ? 'max-w-5xl' : 'max-w-3xl'">
      <ClientOnly>
        <div v-if="isLoading" class="text-center py-12">
          <div class="text-2xl" style="color: var(--text-secondary);">加载中...</div>
        </div>

        <div v-else-if="result" ref="exportRoot" class="rounded-2xl overflow-hidden"
          style="background-color: var(--card-bg); box-shadow: var(--shadow-xl);">

          <!-- 结果头部 -->
          <div class="p-8 text-center" :style="{ backgroundColor: getHeaderColor() }">
            <h2 class="text-3xl font-bold mb-2 text-white">测评结果</h2>
            <p class="text-white/90">{{ result.testTitle }}</p>
            <!-- 评估时间范围：各量表窗口并不一致，结果页要说明这份结果评的是哪个时间段 -->
            <p v-if="resultTimeFrame" class="text-sm mt-1" style="color: rgba(255,255,255,0.85);">
              评估时间范围 · {{ resultTimeFrame }}
            </p>
            <p class="text-sm mt-2 text-white/70">测评时间：{{ formattedTime }}</p>
          </div>

          <!-- SIOSS 正式模式：风险等级横幅 -->
          <div v-if="isFormalTest && siossRisk" class="px-8 pt-6"
            :class="siossRisk.kind === 'danger' ? 'formal-risk-banner formal-risk-banner--danger'
              : siossRisk.kind === 'warn' ? 'formal-risk-banner formal-risk-banner--warn'
              : 'formal-risk-banner formal-risk-banner--ok'">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom: 6px;">
              <span :class="siossRisk.kind === 'danger' ? 'formal-seal formal-seal--danger'
                : siossRisk.kind === 'warn' ? 'formal-seal formal-seal--accent'
                : 'formal-seal formal-seal--ok'">
                {{ siossRisk.kind === 'danger' ? '■ 高风险 ■' : siossRisk.kind === 'warn' ? '■ 警惕 ■' : '■ 提示 ■' }}
              </span>
              <span style="font-size: 0.8125rem; letter-spacing: 0.2em; color: var(--text-muted);">RISK ASSESSMENT · 风险等级</span>
            </div>
            <div class="formal-risk-banner-title">{{ siossRisk.title }}</div>
            <div class="formal-risk-banner-desc">{{ siossRisk.desc }}</div>
            <div class="formal-risk-banner-footer">
              请将这份结果带给专业人员进行评估；如有持续痛苦或出现结束生命的念头，请立即拨打下方危机援助热线。
            </div>
          </div>

          <!-- 分数展示 -->
          <div class="p-8">
            <ResultMbti v-if="isMBTI" :report="mbtiReport" :level="result.level" />
            <ResultPsyAge v-if="isPsyAge" :report="psyAgeReport" />

            <!-- 分数指示器 -->
            <div v-if="canScore" class="text-center mb-8">
              <div class="inline-block relative">
                <svg class="w-48 h-48">
                  <circle cx="96" cy="96" r="88" stroke="var(--primary-light)" stroke-width="12" fill="none" />
                  <circle cx="96" cy="96" r="88" :stroke="severityColor" stroke-width="12" fill="none"
                    :stroke-dasharray="`${circumference} ${circumference}`" :stroke-dashoffset="strokeDashoffset"
                    transform="rotate(-90 96 96)" class="transition-all duration-1000" />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span class="text-5xl font-bold" style="color: var(--text);">{{ displayScore }}</span>
                  <span style="color: var(--text-muted);">/ {{ result.maxScore }}</span>
                </div>
              </div>
            </div>

            <!-- 分数口径说明：含反向计分的量表（如 BIS-11）总分区间会被压窄，
                 只用理论满分作分母会让读者误判分数的相对位置 -->
            <p v-if="scoreNote" class="max-w-xl mx-auto text-xs mb-8 text-center leading-relaxed" style="color: var(--text-muted);">
              {{ scoreNote }}
            </p>

            <!-- 等级标签 -->
            <div v-if="!isMBTI && !isSeven && !isPsyAge && !isMultidim" class="text-center mb-6">
              <div v-if="!canScore" class="text-2xl font-semibold mb-2" style="color: var(--text);">你的测评结果是:</div>

              <div class="inline-block px-6 py-2 rounded-full text-lg font-semibold" :style="levelTone">
                {{ result.level }}
              </div>
            </div>
            <ResultDimensions v-if="enrichedScale" :scores="result.dimensionScores" :test-id="result.testId" />
            <ResultPersonality v-if="isPersonality" :report="result" :test-id="result.testId" />

            <ResultSeven v-if="isSeven" :report="sevenReport" />

            <ResultScl90 v-if="isSCL90 && hasDimensionScores" :scores="result.dimensionScores" />
            <ResultMid60 v-if="isMid60" :result="result" />
            <ResultDes2 v-if="isDES2" :result="result" />
            <ResultMultidim v-if="isMultidim" :report="multidimReport" :result="result" />

            <!-- 建议内容 -->
            <div v-if="!isMBTI && !isSeven && !isPsyAge && !isMultidim" class="rounded-lg p-6 mb-6" style="background-color: var(--primary-light);">
              <h3 class="font-bold text-lg mb-3 flex items-center" style="color: var(--text);">
                <span class="text-2xl mr-2">💡</span>
                专业建议
              </h3>
              <p class="whitespace-pre-line" style="color: var(--text-secondary);">{{ result.suggestion }}</p>
            </div>

            <!-- AI 结果分析：需用户点击并阅读提示后才请求；历史记录里缓存过就直接展示 -->
            <ResultAiAnalysis
              v-if="!toyMode"
              :result="result"
              :risk="siossRisk?.kind === 'danger'"
              :category="resultCategory"
              :time-frame="resultTimeFrame"
              @saved="onAiAnalysisSaved" />

            <!-- 备注（导出时不包含交互编辑区） -->
            <div class="export-ignore rounded-lg p-6 mb-6" :style="{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }">
              <h3 class="font-bold text-lg mb-3 flex items-center" style="color: var(--text);">
                <span class="text-2xl mr-2">📝</span>
                备注
              </h3>
              <p class="text-sm mb-3" style="color: var(--text-secondary);">
                给这次测评写点备注，方便之后回顾当时的状态或想法。
              </p>
              <textarea v-model="noteDraft" rows="4" maxlength="500"
                placeholder="例如：最近加班较多，状态有些疲惫…"
                class="w-full px-4 py-3 rounded-lg text-sm resize-y focus:outline-none transition-all"
                :style="{ backgroundColor: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)' }"></textarea>
              <div class="flex items-center justify-between mt-2">
                <span class="text-xs" style="color: var(--text-muted);">{{ noteDraft.length }}/500</span>
                <button @click="saveNote"
                  class="px-5 py-2 rounded-lg font-medium transition-all"
                  :style="{ backgroundColor: 'var(--primary)', color: 'white' }"
                  @mouseenter="setButtonBg($event, 'var(--primary-dark)')"
                  @mouseleave="setButtonBg($event, 'var(--primary)')">
                  保存备注
                </button>
              </div>
            </div>

            <!-- 严重程度指示器 -->
            <div class="mb-8" v-if="canScore">
              <div class="flex justify-between text-sm mb-2" style="color: var(--text-secondary);">
                <span>严重程度</span>
                <span>{{ Math.round(severityPercent) }}%</span>
              </div>
              <div class="w-full rounded-full h-3" style="background-color: var(--primary-light);">
                <div class="rounded-full h-3 transition-all duration-1000"
                  :style="{ width: `${severityPercent}%`, backgroundColor: severityBarColor }"></div>
              </div>
            </div>

            <!-- 资源链接 -->
            <div v-if="!isMBTI" class="rounded-lg p-4 mb-6"
              :style="isFormalTest ? '' : 'background-color: var(--warning-bg); border-left: 4px solid var(--warning-border);'">
              <template v-if="isFormalTest">
                <div class="formal-resource-card-title">
                  <span style="font-size: 1.125rem;">📞</span>
                  <span>危机援助资源（24 小时）</span>
                </div>
                <ul class="formal-resource-list">
                  <li><b>全国心理援助热线</b> · <a href="tel:12356">12356</a>（24 小时，免费，由国家卫健委统一管理）</li>
                  <li><b>希望 24 热线</b> · <a href="tel:400-161-9995">400-161-9995</a>（24 小时）</li>
                  <li><b>北京心理危机研究与干预中心</b> · <a href="tel:010-82951332">010-82951332</a></li>
                  <li><b>紧急医疗救援</b> · <a href="tel:120">120</a>（或前往就近医院急诊）</li>
                  <li><b>青少年台</b> · <a href="tel:12355">12355</a></li>
                </ul>
              </template>
              <template v-else>
                <h4 class="font-semibold mb-2" style="color: var(--text);">📞 需要帮助？</h4>
                <p class="text-sm" style="color: var(--warning-text);">
                  如果您感到困扰，可以联系以下专业资源：<br>
                  • 希望24热线：400-161-9995（全国心理援助）<br>
                  • 北京心理危机研究与干预中心：010-82951332<br>
                  • 简单心理、壹心理等平台寻求专业咨询
                </p>
              </template>
            </div>

            <!-- 操作按钮（导出时不包含） -->
            <div class="export-ignore flex flex-col sm:flex-row gap-4 flex-wrap">
              <button @click="retakeTest" class="flex-1 py-3 rounded-lg font-semibold transition-all"
                :style="{ backgroundColor: 'var(--primary)', color: 'white', boxShadow: 'var(--shadow-sm)' }"
                @mouseenter="setButtonBg($event, 'var(--primary-dark)')"
                @mouseleave="setButtonBg($event, 'var(--primary)')">
                重新测评
              </button>
              <button @click="copyResult" class="flex-1 py-3 rounded-lg font-semibold transition-all"
                style="background-color: var(--card-bg); color: var(--text-secondary); box-shadow: var(--shadow-sm);"
                @mouseenter="setButtonBg($event, 'var(--bg)')" @mouseleave="setButtonBg($event, 'var(--card-bg)')">
                📋 一键复制结果
              </button>
              <button @click="exportResult('png')" :disabled="!!exporting"
                class="flex-1 py-3 rounded-lg font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style="background-color: var(--card-bg); color: var(--text-secondary); box-shadow: var(--shadow-sm);"
                @mouseenter="setButtonBg($event, 'var(--bg)')" @mouseleave="setButtonBg($event, 'var(--card-bg)')">
                {{ exporting === 'png' ? '生成中…' : '🖼️ 导出 PNG' }}
              </button>
              <button @click="exportResult('pdf')" :disabled="!!exporting"
                class="flex-1 py-3 rounded-lg font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style="background-color: var(--card-bg); color: var(--text-secondary); box-shadow: var(--shadow-sm);"
                @mouseenter="setButtonBg($event, 'var(--bg)')" @mouseleave="setButtonBg($event, 'var(--card-bg)')">
                {{ exporting === 'pdf' ? '生成中…' : '📄 导出 PDF' }}
              </button>
              <button v-if="result.testId" @click="viewHistoryTrend"
                class="flex-1 py-3 rounded-lg font-semibold transition-all"
                style="background-color: var(--card-bg); color: var(--text-secondary); box-shadow: var(--shadow-sm);"
                @mouseenter="setButtonBg($event, 'var(--bg)')" @mouseleave="setButtonBg($event, 'var(--card-bg)')">
                📈 历年趋势
              </button>
              <button @click="goHome" class="flex-1 py-3 rounded-lg font-semibold transition-all"
                style="background-color: var(--card-bg); color: var(--text-secondary); box-shadow: var(--shadow-sm);"
                @mouseenter="setButtonBg($event, 'var(--bg)')" @mouseleave="setButtonBg($event, 'var(--card-bg)')">
                返回首页
              </button>
            </div>
          </div>
        </div>

        <div v-else class="text-center py-12">
          <div class="text-2xl" style="color: var(--text-secondary);">未找到测评结果</div>
          <button @click="goHome" class="mt-4 px-6 py-2 rounded-lg"
            style="background-color: var(--primary); color: white;">
            返回首页
          </button>
        </div>
      </ClientOnly>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAnswerStore } from '~/stores/answer'
import { getResultRecord } from '~/utils/result-store'

const route = useRoute()
const router = useRouter()
const answerStore = useAnswerStore()
const { $toast } = useNuxtApp()
const apiUrl = useInternalApi()
// Toy 构建：AI 解读走 ClouderyApi（跨域且属外部服务），Toy 内不展示该入口
const toyMode = Boolean(useRuntimeConfig().public.toyMode)

// 获取结果
const result = ref<any>(null)
const isLoading = ref(true)

// 备注草稿
const noteDraft = ref('')

// 保存备注：写回结果并同步最近结果与历史记录。
// Toy 构建里备注属于玩家输入文本，写回前必须先过 B站 SDK 的 checkInputSafety；
// 未通过或检测没跑成（unavailable）都不保存。
const saveNote = async () => {
  if (!result.value?.testId) return
  if (toyMode && noteDraft.value.trim()) {
    const safety = await checkToyInputSafety(noteDraft.value, 'result-note')
    if (!safety.passed) {
      $toast.error(
        safety.status === 'rejected' ? '备注包含不适合展示的内容，请修改后再保存' : '暂时无法验证备注内容，请稍后再试',
        '无法保存',
      )
      return
    }
  }
  answerStore.updateResultNote(noteDraft.value)
  $toast.success(noteDraft.value ? '备注已保存' : '备注已清除', '完成')
}

// AI 分析生成后回存本机记录：同一份结果再次打开时直接复用，不重复花模型额度
const onAiAnalysisSaved = (aiAnalysis: any) => {
  const updated = answerStore.updateResultAiAnalysis(aiAnalysis)
  if (updated) result.value = updated
}

// 无总分（或总分无实际意义）的量表，以类型等级作为主要内容；
// 清单统一来自 app/utils/test-display.ts（自动导入）

// 将结果整理为便于分享 / 供 AI 评估的 Markdown 文本
const buildResultSummary = (r: any): string => {
  const time = r.timestamp ? new Date(r.timestamp).toLocaleString('zh-CN') : '未知时间'
  const lines: string[] = []
  lines.push(`# 测评结果 · ${r.testTitle || r.testId}`)
  lines.push('')
  lines.push(`- 量表：${r.testTitle || r.testId}${r.testId ? `（${r.testId}）` : ''}`)
  if (resultTimeFrame.value) lines.push(`- 评估时间范围：${resultTimeFrame.value}`)
  lines.push(`- 测评时间：${time}`)

  const typeOnly = isTypeOnlyTest(r.testId)
  if (typeOnly) {
    lines.push(`- 结果类型：${r.level || '--'}`)
    if (r.totalScore) lines.push(`- 参考分数：${r.totalScore}`)
  } else {
    lines.push(`- 总分：${r.totalScore ?? 0} / ${r.maxScore ?? '--'}`)
    if (r.level) lines.push(`- 等级：${r.level}`)
  }
  // 类型型量表的 severity 与「总分」同源，对读者没有意义，不再输出
  if (!typeOnly && r.severity !== undefined && r.severity !== null) {
    lines.push(`- 严重程度：${Math.round(r.severity * 100)}%`)
  }

  // 维度分数（各量表结构不一，做通用提取）
  const dims = r.dimensionScores && typeof r.dimensionScores === 'object'
    ? Object.entries(r.dimensionScores).filter(([, d]) => d && typeof d === 'object' && !Array.isArray(d))
    : []
  if (dims.length > 0) {
    lines.push('')
    lines.push('## 维度')
    for (const [key, d] of dims) {
      const dim = d as any
      const name = dim.name || dim.title || key
      const score = dim.average ?? dim.score ?? dim.total
      const parts = [`- ${name}`]
      if (score !== undefined && score !== null) {
        parts.push(`得分 ${score}`)
        if (dim.max) parts.push(`/ ${dim.max}`)
      }
      if (dim.level) parts.push(`· ${dim.level}`)
      lines.push(parts.join(' '))
    }
  }

  if (r.suggestion) {
    lines.push('')
    lines.push('## 专业建议')
    lines.push(r.suggestion)
  }

  if (r.note) {
    lines.push('')
    lines.push('## 我的备注')
    lines.push(r.note)
  }

  lines.push('')
  lines.push('> 本结果由心灵驿站（https://pt.cldery.com）自动生成，为自我筛查参考，不能替代专业心理医生的诊断。')
  return lines.join('\n')
}

// 跳到趋势页并只看这一份量表：同一量表的多次结果在那里连成折线
const viewHistoryTrend = () => {
  const id = result.value?.testId
  router.push(id ? { path: '/trends', query: { test: id } } : '/trends')
}

// 一键复制结果
const copyResult = async () => {
  if (!result.value) return
  const text = buildResultSummary(result.value)
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    $toast.success('测评结果已复制，可直接粘贴分享', '完成')
  } catch (e) {
    console.error('复制结果失败', e)
    $toast.error('复制失败，请手动选择文本复制', '提示')
  }
}

// 导出结果（PNG / PDF）：捕获结果卡片，过滤掉带 export-ignore 的交互元素
const exportRoot = ref<HTMLElement | null>(null)
const { exporting, exportPng, exportPdf } = useResultExport()

const exportResult = async (kind: 'png' | 'pdf') => {
  if (!result.value) return
  const base = `测评结果-${result.value.testTitle || result.value.testId || ''}`
  if (kind === 'png') await exportPng(exportRoot.value, base)
  else await exportPdf(exportRoot.value, base)
}

// 高敏感量表（自杀 / 自伤类）使用正式模式，与测试页共用 FORMAL_TESTS
const FORMAL_TESTS = ['sioss']
const isFormalTest = computed(() => FORMAL_TESTS.includes(result.value?.testId))

// 判断应该计分
const canScore = ref(false)
// 评估时间范围：由 /api/tests/list 下发（各量表窗口不一致，结果里也要能说明）
const resultTimeFrame = ref('')
// 量表分类（symptom / special / personality …）：AI 分析据此判断是否人格类量表
const resultCategory = ref('')

// 人格性格类量表通常无总分，不展示分数环；BIS/BPAQ 虽属人格特质类但有总分。
// 多维自评量表由专用报告组件呈现，同样不使用通用分数环。
const syncCanScore = async () => {
  try {
    const testId = result.value?.testId
    if (!testId) {
      canScore.value = false
      return
    }
    await nextTick()
    const testList = ((await $fetch<any>(apiUrl('/api/tests/list')))?.data) || []
    const found = testList.find((el: any) => el.id === testId)
    resultTimeFrame.value = found?.timeFrame || ''
    resultCategory.value = found?.category || ''
    const scoredPersonality = ['bis', 'bpaq'].includes(testId)
    canScore.value = found
      ? (found.category === 'symptom' || found.category === 'special' || scoredPersonality) &&
        !isTypeOnlyTest(testId)
      : false
  } catch (e) {
    canScore.value = false
  }
}

// 加载结果的方法
const loadResult = async () => {
  isLoading.value = true

  // 旧版本把结果存在 sessionStorage（每个量表一条、会被覆盖），
  // 首次进入时搬进本机存档，避免升级后历史直接消失
  answerStore.migrateLegacyResults()

  // 历史页「查看」会带上记录键：只装载，不新建记录
  const key = typeof route.query.key === 'string' ? route.query.key : ''
  if (key) {
    const record = getResultRecord(key)
    if (record) {
      answerStore.loadResultRecord(record, key)
      result.value = record
      noteDraft.value = record.note || ''
      await syncCanScore()
      isLoading.value = false
      return
    }
    $toast.error('该条历史记录已不存在', '提示')
  }

  let resultData = answerStore.getResult()

  if (!resultData) {
    resultData = answerStore.getLastResult()
  }

  result.value = resultData
  // 同步备注草稿（刚完成测评或从历史页打开时带出已有备注）
  noteDraft.value = resultData?.note || ''

  await syncCanScore()
  isLoading.value = false
}

// 结果在本机存档（localStorage）里，只有浏览器读得到。
// 这里原先写的是顶层 await loadResult()：服务端渲染时同样会执行，
// 那时 getResultRecord 读不到记录会返回 null，代码随即走到下面的
// $toast.error(...) —— 而 $toast 由 app/plugins/toast.client.ts 提供，
// 服务端没有这个实例，于是整页 500（Cannot read properties of undefined
// (reading 'error')）。改为在 onMounted 里执行，服务端只输出 <ClientOnly> 的空壳。

// 判断是否为 SCL90
const isSCL90 = computed(() => result.value?.testId === 'scl90')

// 判断是否为 MBTI
const isMBTI = computed(() => result.value?.testId === 'mbti')

// 判断是否为 七宗罪与七美德
const isSeven = computed(() => result.value?.testId === 'seven')
const isPsyAge = computed(() => result.value?.testId === 'psy-age')
const isMid60 = computed(() => result.value?.testId === 'mid60')
const isDES2 = computed(() => result.value?.testId === 'des2')
const isSdq20 = computed(() => result.value?.testId === 'sdq20')
const isYbocs = computed(() => result.value?.testId === 'ybocs')
const isOcir = computed(() => result.value?.testId === 'ocir')
const isPtsd = computed(() => result.value?.testId === 'ptsd')
const isPanic = computed(() => result.value?.testId === 'panic')
const isSocial = computed(() => result.value?.testId === 'social')
const isPhobia = computed(() => result.value?.testId === 'phobia')
const isAgora = computed(() => result.value?.testId === 'agora')
const isSepanx = computed(() => result.value?.testId === 'sepanx')
const isMultidim = computed(() => result.value?.testId === 'multidim')
const multidimReport = computed(() => result.value?.multidimReport || null)
const psyAgeReport = computed(() => result.value?.psyAgeReport)

const mbtiReport = computed(() => result.value?.mbtiReport || null)

const sevenReport = computed(() => result.value?.sevenReport || null)

// SIOSS 风险等级（与 scoreSIOSS.level 同步）：阳性 / 危险信号 / 作答无效 / 阴性
const siossRisk = computed(() => {
  if (result.value?.testId !== 'sioss') return null
  const level = String(result.value?.level || '')
  const ds = result.value?.dimensionScores || {}
  if (level.includes('筛查阳性') || level.includes('自杀意念（')) {
    return { kind: 'danger', badge: '筛查阳性', title: '高风险 · 请尽快寻求专业评估', desc: '本结果提示您近期可能存在较明显的自杀意念。SIOSS 为筛查工具，不能替代临床诊断，但请您尽快将这份结果带给专业人员进行评估，并告知一位您信任的人。' }
  }
  if (level.includes('危险信号')) {
    return { kind: 'warn', badge: '危险信号', title: '存在需要关注的自杀相关危险信号', desc: '即便总分未达阳性标准，您对部分关键条目（"想结束自己的生命""我曾经自杀过""有时我想一死了之"等）作出了肯定回答——这是必须严肃对待的危险信号，请尽快寻求专业评估，而不是"再等等看"。' }
  }
  if ((ds.concealment || {}).valid === false || level.includes('参考价值有限')) {
    return { kind: 'warn', badge: '结果参考有限', title: '本次结果参考价值有限', desc: '您的掩饰（测谎）维度得分偏高，说明作答时可能没有完全如实回答。请在安心、私密的环境下重新如实作答一次——这本身也是对您自己的保护。' }
  }
  return { kind: 'ok', badge: '本次未检出明显自杀意念', title: '本次未检出明显自杀意念', desc: '自杀意念可能随情绪、压力和生活处境而波动。如果某一天您感到痛苦难以承受，或脑海中出现死亡相关念头，请不要忽视，可向信任的人倾诉，或拨打 12356 心理援助热线。' }
})

// 判断是否有维度分数
const hasDimensionScores = computed(() => {
  return result.value?.dimensionScores && Object.keys(result.value.dimensionScores).length > 0
})

// 人格性格类：是否展示详细解读（16PF / 气质 / EPQ・EPQ-RSC）
const isPersonality = computed(() => {
  const id = result.value?.testId
  return !!id && ['sixteenPF', 'temperament', 'epq', 'epq-rsc'].includes(id)
})

// 需要展示维度剖面的量表（除文字外还有维度数据）
const enrichedScale = computed(() => {
  const id = result.value?.testId
  return !!id && ['epq', 'epq-rsc', 'temperament', 'bpns', 'ipip-eis', 'sixteenPF', 'sccs', 'pss', 'sds', 'sas', 'rses', 'asrm', 'phq9', 'gad7', 'sioss', 'bis', 'bpaq', 'mid60', 'des2', 'sdq20', 'ybocs', 'ocir', 'ptsd', 'panic', 'social', 'phobia', 'agora', 'sepanx', 'audit', 'igds', 'eat26', 'scoff', 'asrs', 'ecrr', 'psqi', 'swls', 'hspr', 'spnq'].includes(id) && hasDimensionScores.value
})

// 显示分数（处理 MBTI 等特殊量表）
const displayScore = computed(() => {
  if (result.value?.testId === 'mbti') {
    return result.value?.level || '--'
  }
  return result.value?.totalScore || 0
})

// 分数口径说明（仅在下发时展示，例如 BIS-11 的可达区间说明）
const scoreNote = computed(() => result.value?.scoreNote || '')

// 计算属性
const circumference = 2 * Math.PI * 88
const strokeDashoffset = computed(() => {
  const percent = 1 - (result.value?.severity || 0)
  return circumference * percent
})

const severityPercent = computed(() => {
  return (result.value?.severity || 0) * 100
})

const formattedTime = computed(() => {
  if (!result.value?.timestamp) return ''
  return new Date(result.value.timestamp).toLocaleString('zh-CN')
})

// 根据测试类型获取头部颜色
const getHeaderColor = () => {
  const testId = result.value?.testId
  if (testId === 'scl90') return 'var(--primary)'
  if (testId === 'mbti') return 'var(--personality)'
  return 'var(--primary)'
}

const severityColor = computed(() => {
  const severity = result.value?.severity || 0
  if (severity < 0.3) return 'var(--special)'
  if (severity < 0.6) return 'var(--personality)'
  return 'var(--primary)'
})

// 严重度配色统一走 --sev-* 令牌（见 app/utils/severity.ts）
const sevRankValue = computed(() => sevRankFromScore(result.value?.severity ?? 0))
const levelTone = computed(() => sevTone(sevRankValue.value))
const severityBarColor = computed(() => sevColor(sevRankValue.value))

const setButtonBg = (event: Event, color: string) => {
  const target = event.currentTarget
  if (target instanceof HTMLElement) {
    target.style.backgroundColor = color
  }
}

// 装载结果、并在没有结果时重定向到首页。
// 两步必须都在浏览器里、且按顺序执行：服务端渲染阶段既没有 localStorage，
// 也没有 $toast（client-only 插件），放顶层执行会让 /result 直接 500。
onMounted(async () => {
  await loadResult()
  if (!result.value) {
    router.push('/')
  }
})

function retakeTest() {
  const testId = result.value?.testId
  if (testId) {
    router.push(`/test/${testId}`)
  } else {
    router.push('/')
  }
}

function goHome() {
  router.push('/')
}
</script>
