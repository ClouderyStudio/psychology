<template>
  <div class="min-h-screen flex flex-col">
    <NavBar />
    <main class="flex-grow">
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </main>
    <Footer />
  </div>
</template>

<script setup>
const { init } = useTheme()
const { init: initFontScale } = useFontScale()
const { init: initFontFamily } = useFontFamily()
const { init: initFontWeight } = useFontWeight()
const { init: initHanVariant } = useHanVariant()
const { init: initA11yPrefs } = useA11yPrefs()

useHead({
  title: '心灵驿站 | 心理测评中心',
  meta: [
    { name: 'description', content: '专业的心理健康测评工具，提供抑郁、焦虑、压力等专业量表评估' },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { name: 'msvalidate.01', content: 'A7AB83FAB118954FBD9E3B3EB7F30328' }
  ]
})

// 尽早初始化主题、字号、字体、字重、字形与无障碍偏好，避免闪烁
// （首屏更早的一次由 nuxt.config.ts 的内联脚本完成，这里负责同步响应式状态；
//   繁体的文本替换另由 plugins/han-variant.client.ts 在挂载后执行）
init()
initFontScale()
initFontFamily()
initFontWeight()
initHanVariant()
initA11yPrefs()
</script>