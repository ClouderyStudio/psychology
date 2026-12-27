<template>
  <!--
    站外链接：普通站点渲染 <a>；Toy 构建（toyMode）下换行内 <span>，
    保留文字与样式但不产生可点击的站外跳转（B站 Toy 审核不允许）。
  -->
  <a v-if="!plain" :href="href" target="_blank" rel="noopener noreferrer"><slot /></a>
  <span v-else><slot /></span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ href: string; plain?: boolean }>(), { plain: false })
</script>
