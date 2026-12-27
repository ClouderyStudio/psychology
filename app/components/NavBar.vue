<template>
  <nav class="sticky top-0 z-50 w-full transition-all duration-300" :class="{ 'shadow-lg': isScrolled }"
    style="background-color: var(--card-bg);">
    <div class="container mx-auto px-4">
      <div class="flex items-center justify-between h-16">
        <!-- Logo 和网站名称 -->
        <div class="flex items-center space-x-3 cursor-pointer" @click="goHome">
          <div class="w-8 h-8 rounded-lg flex items-center justify-center"
            style="background-color: var(--primary-light);">
            <span class="text-xl">🧠</span>
          </div>
          <span class="font-semibold text-lg hidden sm:inline" style="color: var(--text);">
            心灵驿站
          </span>
          <span class="font-semibold text-lg sm:hidden" style="color: var(--text);">
            心灵驿站
          </span>
        </div>

        <!-- 桌面端导航链接 -->
        <div class="hidden md:flex items-center space-x-6">
          <NuxtLink to="/" class="nav-link" :class="{ active: isActive('/') }">
            首页
          </NuxtLink>
          <NuxtLink to="/about" class="nav-link" :class="{ active: isActive('/about') }">
            关于我们
          </NuxtLink>
          <NuxtLink to="/resources" class="nav-link" :class="{ active: isActive('/resources') }">
            心理资源
          </NuxtLink>

          <!-- 偏好设置入口（外观 / 主题配色 / 阅读偏好 / 无障碍 合并为一个面板） -->
          <div ref="prefWrap" class="relative z-40">
            <button @click="togglePrefPanel"
              class="w-8 h-8 rounded-full flex items-center justify-center transition-all"
              :style="{ backgroundColor: 'var(--primary-light)' }"
              :title="'偏好设置（' + appearanceLabel + ' · 配色：' + currentAccentLabel + ' · 字号：' + currentFontScaleLabel + '）'"
              aria-haspopup="true"
              :aria-expanded="prefOpen"
              @mouseenter="elStyle($event, { boxShadow: '0 0 0 2px ' + currentAccentColor })"
              @mouseleave="elStyle($event, { boxShadow: 'none' })">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: var(--primary);">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <div v-if="prefOpen" class="absolute right-0 top-full mt-2 w-64 rounded-xl p-3 max-h-[75vh] overflow-y-auto"
              style="background-color: var(--card-bg); box-shadow: var(--shadow-lg);">
              <!-- 外观：亮/暗/跟随系统 -->
              <div class="text-xs font-medium mb-2" style="color: var(--text-secondary);">外观</div>
              <div class="flex items-center gap-2">
                <button v-for="opt in themeModeOptions" :key="opt.id" type="button" @click="setThemeMode(opt.id)"
                  class="flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  :style="{
                    backgroundColor: themeMode === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                    border: themeMode === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                    color: themeMode === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :title="opt.desc"
                  :aria-pressed="themeMode === opt.id">
                  {{ opt.label }}
                </button>
              </div>

              <!-- 主题配色 -->
              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">主题配色（亮/暗适配）</div>
              <div class="grid grid-cols-3 gap-2">
                <button v-for="opt in accentOptions" :key="opt.id"
                  class="flex flex-col items-center gap-1 rounded-lg p-2 transition-all"
                  :style="{ backgroundColor: 'var(--bg)' }"
                  @click="setAccent(opt.id)">
                  <span class="w-6 h-6 rounded-full inline-block border"
                    :style="{ backgroundColor: opt.color, borderColor: 'var(--border)', boxShadow: accent === opt.id ? '0 0 0 2px ' + opt.color : 'none' }"></span>
                  <span class="text-[0.6875rem] leading-tight text-center" style="color: var(--text);">{{ accentLabel(opt) }}</span>
                </button>
              </div>

              <!-- 阅读偏好 -->
              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">文字大小</div>
              <div class="flex flex-col gap-1">
                <button v-for="opt in fontScaleOptions" :key="opt.id" type="button" @click="setFontScale(opt.id)"
                  class="flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left"
                  :style="{
                    backgroundColor: fontScale === opt.id ? 'var(--primary-light)' : 'transparent',
                    color: fontScale === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :aria-pressed="fontScale === opt.id">
                  <span class="text-xs">{{ opt.label }}</span>
                  <span class="text-xs" style="color: var(--text-secondary);">{{ opt.desc }}</span>
                </button>
              </div>

              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">字体</div>
              <div class="flex flex-col gap-1">
                <button v-for="opt in fontFamilyOptions" :key="opt.id" type="button" @click="setFontFamily(opt.id)"
                  class="flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left"
                  :style="{
                    backgroundColor: fontFamily === opt.id ? 'var(--primary-light)' : 'transparent',
                    color: fontFamily === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :aria-pressed="fontFamily === opt.id">
                  <span class="text-xs" :style="{ fontFamily: 'var(' + opt.stackVar + ')' }">{{ opt.label }}</span>
                  <span class="text-xs text-right" style="color: var(--text-secondary);">{{ opt.desc }}</span>
                </button>
              </div>

              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">字重</div>
              <div class="flex flex-col gap-1">
                <button v-for="opt in fontWeightOptions" :key="opt.id" type="button" @click="setFontWeight(opt.id)"
                  class="flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left"
                  :style="{
                    backgroundColor: fontWeight === opt.id ? 'var(--primary-light)' : 'transparent',
                    color: fontWeight === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :aria-pressed="fontWeight === opt.id">
                  <span class="text-xs"
                    :style="{ fontWeight: opt.id === 'bold' ? 'var(--fw-semibold)' : 'var(--fw-normal)' }">{{ opt.label }}</span>
                  <span class="text-xs" style="color: var(--text-secondary);">{{ opt.desc }}</span>
                </button>
              </div>

              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">字形</div>
              <div class="flex flex-col gap-1">
                <button v-for="opt in hanVariantOptions" :key="opt.id" type="button" @click="setHanVariant(opt.id)"
                  class="flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left"
                  :style="{
                    backgroundColor: hanVariant === opt.id ? 'var(--primary-light)' : 'transparent',
                    color: hanVariant === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :aria-pressed="hanVariant === opt.id">
                  <span class="text-xs">{{ opt.label }}</span>
                  <span class="text-xs" style="color: var(--text-secondary);">{{ opt.desc }}</span>
                </button>
              </div>

              <!-- 无障碍：与「外观」一样是三档，默认跟随系统 -->
              <div class="text-xs font-medium mt-3 mb-2 pt-2" style="color: var(--text-secondary);"
                :style="{ borderTop: '1px solid var(--border)' }">无障碍 · 减少动态效果</div>
              <div class="flex items-center gap-2">
                <button v-for="opt in motionModeOptions" :key="opt.id" type="button" @click="setMotionMode(opt.id)"
                  class="flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  :style="{
                    backgroundColor: motionMode === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                    border: motionMode === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                    color: motionMode === opt.id ? 'var(--primary)' : 'var(--text)',
                  }"
                  :title="opt.desc"
                  :aria-pressed="motionMode === opt.id">
                  {{ opt.label }}
                </button>
              </div>
              <p class="text-[0.6875rem] leading-snug mt-1" style="color: var(--text-muted);">
                跟随系统时按系统的「减少动态效果」设置执行；选「减少动态」会关闭页面过渡、自动前进与平滑滚动。
              </p>
            </div>
          </div>

          <!-- 进度指示器 -->
          <ClientOnly>
            <div v-if="hasUnfinishedTests" class="relative ml-2 cursor-pointer"
              @click.stop="showProgressPanel = !showProgressPanel">
              <div class="w-8 h-8 rounded-full flex items-center justify-center transition-all"
                style="background-color: var(--warning-bg);"
                @mouseenter="elStyle($event, { backgroundColor: 'var(--warning-border)' })"
                @mouseleave="elStyle($event, { backgroundColor: 'var(--warning-bg)' })">
                <span class="text-sm">📋</span>
              </div>
              <span class="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center"
                style="background-color: var(--primary); color: white;">
                {{ unfinishedCount }}
              </span>
            </div>
          </ClientOnly>

          <!-- 内部测试入口 -->
          <button v-if="!toyMode" @click="openInternalTest" class="internal-test-entry" title="内部测试">
            <span>🔐</span> 内部测试
          </button>

          <!-- 测试历史入口 -->
          <NuxtLink to="/history" class="nav-link history-entry" :class="{ active: isActive('/history') }"
            title="查看所有测试历史">
            🕘 测试历史
          </NuxtLink>

          <!-- 账号入口：Toy 环境走 B站 Toy SDK 身份；普通站点走云术身份中心 -->
          <button v-if="toyMode" @click="onToyAccountClick" class="nav-link account-entry" :title="toyAccountTitle">
            <img v-if="toyProfile?.avatar" :src="toyProfile.avatar" alt="" class="w-5 h-5 rounded-full inline-block object-cover align-[-2px]" />
            <span v-else>👤</span>
            {{ toyAccountLabel }}
          </button>
          <NuxtLink v-else to="/account" class="nav-link account-entry" :class="{ active: isActive('/account') }"
            :title="accountTitle">
            👤 {{ accountLabel }}
          </NuxtLink>
        </div>

        <!-- 移动端菜单按钮 -->
        <button @click="toggleMobileMenu"
          class="mobile-menu-toggle md:hidden p-2 rounded-lg transition-colors" style="color: var(--text);"
          @mouseenter="elStyle($event, { backgroundColor: 'var(--primary-light)' })"
          @mouseleave="elStyle($event, { backgroundColor: 'transparent' })">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path v-if="!mobileMenuOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"></path>
            <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12">
            </path>
          </svg>
        </button>

        <!-- Win98 经典标题栏三连按钮：仅 win98 主题由 CSS 显示，其余主题隐藏；✕ 开合菜单 -->
        <div class="win98-caption md:hidden items-center">
          <button type="button" class="win98-cap-btn win98-cap-min" @click="toggleMobileMenu" title="菜单"
            aria-label="打开菜单"><span>_</span></button>
          <button type="button" class="win98-cap-btn win98-cap-max" @click="toggleMobileMenu" title="菜单"
            aria-label="打开菜单"><span>□</span></button>
          <button type="button" class="win98-cap-btn win98-cap-close" @click="toggleMobileMenu" title="关闭"
            aria-label="切换菜单"><span>✕</span></button>
        </div>
      </div>

      <!-- 进度面板（下拉） -->
      <ClientOnly>
        <div v-if="showProgressPanel && hasUnfinishedTests" class="absolute right-0 mt-2 w-80 rounded-lg shadow-lg z-50"
          style="background-color: var(--card-bg); box-shadow: var(--shadow-lg);">
          <div class="p-4">
            <div class="flex justify-between items-center mb-3">
              <h3 class="font-semibold" style="color: var(--text);">未完成的测评</h3>
              <button @click="clearAllProgress" class="text-xs px-2 py-1 rounded transition-colors"
                style="background-color: var(--warning-bg); color: var(--warning-text);">
                清空全部
              </button>
            </div>
            <div class="space-y-2 max-h-64 overflow-y-auto">
              <div v-for="test in unfinishedTestsList" :key="test.id"
                class="p-2 rounded cursor-pointer transition-colors" @click="continueTest(test.id)"
                @mouseenter="elStyle($event, { backgroundColor: 'var(--bg)' })"
                @mouseleave="elStyle($event, { backgroundColor: 'transparent' })">
                <div class="flex justify-between items-center">
                  <span class="text-sm font-medium" style="color: var(--text);">{{ test.title }}</span>
                  <span class="text-xs" style="color: var(--text-muted);">{{ test.completed }}/{{ test.total }}题</span>
                </div>
                <div class="w-full rounded-full h-1 mt-1" style="background-color: var(--primary-light);">
                  <div class="rounded-full h-1"
                    :style="{ width: (test.completed / test.total) * 100 + '%', backgroundColor: 'var(--primary)' }">
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ClientOnly>
    </div>

    <!-- 移动端菜单（fixed 覆盖层 + 内部滚动：sticky 导航内的 absolute 菜单会钉死在视口，超高部分无法到达） -->
    <div v-if="mobileMenuOpen" class="mobile-menu-panel md:hidden absolute top-16 left-0 right-0 shadow-lg"
      style="background-color: var(--card-bg);">
      <div class="flex flex-col p-4 space-y-3">
        <NuxtLink to="/" class="mobile-nav-link" :class="{ 'mobile-active': isActive('/') }"
          @click="mobileMenuOpen = false">
          首页
        </NuxtLink>
        <NuxtLink to="/about" class="mobile-nav-link" :class="{ 'mobile-active': isActive('/about') }"
          @click="mobileMenuOpen = false">
          关于我们
        </NuxtLink>
        <NuxtLink to="/resources" class="mobile-nav-link" :class="{ 'mobile-active': isActive('/resources') }"
          @click="mobileMenuOpen = false">
          心理资源
        </NuxtLink>
        <NuxtLink to="/history" class="mobile-nav-link" :class="{ 'mobile-active': isActive('/history') }"
          @click="mobileMenuOpen = false">
          🕘 测试历史
        </NuxtLink>
        <button v-if="toyMode" @click="onToyAccountClick" class="mobile-nav-link text-left" :title="toyAccountTitle">
          <img v-if="toyProfile?.avatar" :src="toyProfile.avatar" alt="" class="w-5 h-5 rounded-full inline-block object-cover align-[-2px]" />
          <span v-else>👤</span>
          {{ toyAccountLabel }}
        </button>
        <NuxtLink v-else to="/account" class="mobile-nav-link" :class="{ 'mobile-active': isActive('/account') }"
          @click="mobileMenuOpen = false">
          👤 {{ accountLabel }}
        </NuxtLink>

        <!-- 移动端内部测试入口 -->
        <button v-if="!toyMode" @click="openInternalTest" class="mobile-nav-link text-left">
          🔐 内部测试
        </button>

        <!-- 移动端偏好设置（外观 / 主题配色 / 阅读偏好 / 无障碍） -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">外观</div>
          <div class="flex items-center gap-2">
            <button v-for="opt in themeModeOptions" :key="opt.id" type="button" @click="setThemeMode(opt.id)"
              class="flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
              :style="{
                backgroundColor: themeMode === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: themeMode === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                color: themeMode === opt.id ? 'var(--primary)' : 'var(--text)',
              }"
              :title="opt.desc" :aria-pressed="themeMode === opt.id">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- 移动端主题配色 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">主题配色</div>
          <!-- 允许换行：配色已增至 11 套，且「大字号」放大后圆点会变宽 -->
          <div class="accent-dots flex flex-wrap items-center gap-2">
            <button v-for="opt in accentOptions" :key="opt.id"
              class="w-7 h-7 rounded-full flex items-center justify-center transition-all"
              :style="{ backgroundColor: opt.color, boxShadow: accent === opt.id ? '0 0 0 2px var(--text)' : 'none' }"
              :title="opt.label" @click="setAccent(opt.id)">
            </button>
          </div>
        </div>

        <!-- 移动端文字大小 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">文字大小</div>
          <div class="flex items-center gap-2">
            <button v-for="opt in fontScaleOptions" :key="opt.id" type="button" @click="setFontScale(opt.id)"
              class="flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
              :style="{
                backgroundColor: fontScale === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: fontScale === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                color: fontScale === opt.id ? 'var(--primary)' : 'var(--text)',
              }"
              :aria-pressed="fontScale === opt.id">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- 移动端字体 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">字体</div>
          <div class="grid grid-cols-2 gap-2">
            <button v-for="opt in fontFamilyOptions" :key="opt.id" type="button" @click="setFontFamily(opt.id)"
              class="px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
              :style="{
                backgroundColor: fontFamily === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: fontFamily === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                color: fontFamily === opt.id ? 'var(--primary)' : 'var(--text)',
                fontFamily: 'var(' + opt.stackVar + ')',
              }"
              :aria-pressed="fontFamily === opt.id">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- 移动端字重 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">字重</div>
          <div class="flex items-center gap-2">
            <button v-for="opt in fontWeightOptions" :key="opt.id" type="button" @click="setFontWeight(opt.id)"
              class="flex-1 px-2 py-1.5 rounded-lg text-xs transition-all"
              :style="{
                backgroundColor: fontWeight === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: fontWeight === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                color: fontWeight === opt.id ? 'var(--primary)' : 'var(--text)',
                fontWeight: opt.id === 'bold' ? 'var(--fw-semibold)' : 'var(--fw-normal)',
              }"
              :aria-pressed="fontWeight === opt.id">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- 移动端字形（繁简）—— 两档繁体同名，故把区分用的 desc 一并显示 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">字形</div>
          <div class="grid grid-cols-3 gap-2">
            <button v-for="opt in hanVariantOptions" :key="opt.id" type="button" @click="setHanVariant(opt.id)"
              class="px-1 py-1.5 rounded-lg text-center transition-all"
              :style="{
                backgroundColor: hanVariant === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: hanVariant === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
              }"
              :aria-pressed="hanVariant === opt.id">
              <span class="block font-semibold" style="font-size: 0.75rem;"
                :style="{ color: hanVariant === opt.id ? 'var(--primary)' : 'var(--text)' }">{{ opt.label }}</span>
              <span class="block" style="font-size: 0.625rem; color: var(--text-secondary);">{{ opt.desc }}</span>
            </button>
          </div>
        </div>

        <!-- 移动端无障碍 -->
        <div class="pt-2 mt-1 space-y-1.5">
          <div class="text-xs font-medium" style="color: var(--text-secondary);">无障碍 · 减少动态效果</div>
          <div class="flex items-center gap-2">
            <button v-for="opt in motionModeOptions" :key="opt.id" type="button" @click="setMotionMode(opt.id)"
              class="flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
              :style="{
                backgroundColor: motionMode === opt.id ? 'var(--primary-light)' : 'var(--bg)',
                border: motionMode === opt.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                color: motionMode === opt.id ? 'var(--primary)' : 'var(--text)',
              }"
              :title="opt.desc" :aria-pressed="motionMode === opt.id">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- 移动端进度显示 -->
        <ClientOnly>
          <div v-if="hasUnfinishedTests" class="pt-2 mt-2 border-t" style="border-color: var(--primary-light);">
            <div class="text-sm font-medium mb-2" style="color: var(--text-secondary);">未完成测评 ({{ unfinishedCount }})
            </div>
            <div class="space-y-2">
              <div v-for="test in unfinishedTestsList" :key="test.id" class="p-2 rounded cursor-pointer"
                style="background-color: var(--bg);" @click="continueTest(test.id)">
                <div class="flex justify-between items-center">
                  <span class="text-sm" style="color: var(--text);">{{ test.title }}</span>
                  <span class="text-xs" style="color: var(--text-muted);">{{ test.completed }}/{{ test.total }}</span>
                </div>
                <div class="w-full rounded-full h-1 mt-1" style="background-color: var(--primary-light);">
                  <div class="rounded-full h-1"
                    :style="{ width: (test.completed / test.total) * 100 + '%', backgroundColor: 'var(--primary)' }">
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ClientOnly>
      </div>
    </div>

    <!-- 内部测试密码弹窗 -->
    <Teleport to="body">
      <Transition name="internal-fade">
        <div v-if="internalTestOpen" class="internal-modal-overlay" @click="closeInternalTest">
          <div class="internal-modal-card" @click.stop>
            <div class="internal-modal-icon">🔐</div>
            <div class="internal-modal-body">
              <h3 class="internal-modal-title">内部测试</h3>
              <p class="internal-modal-message">此区域仅限内部人员访问，请输入访问密码</p>
              <input ref="passwordInput" v-model="internalPassword" type="password" class="internal-modal-input"
                placeholder="请输入密码" autocomplete="off" @keyup.enter="submitInternalPassword" />
              <p v-if="passwordError" class="internal-modal-error">⚠️ 密码错误，请重试</p>
              <div class="internal-modal-buttons">
                <button class="internal-modal-btn internal-modal-btn-cancel" @click="closeInternalTest">取消</button>
                <button class="internal-modal-btn internal-modal-btn-confirm" @click="submitInternalPassword">进入</button>
              </div>
            </div>
            <button class="internal-modal-close" @click="closeInternalTest">✕</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </nav>
</template>

<script setup lang="ts">
const router = useRouter()
const route = useRoute()
const { $toast, $confirm } = useNuxtApp()
const apiUrl = useInternalApi()
// Toy 构建：隐藏依赖站外跳转 / 外部身份服务的入口
const toyMode = Boolean(useRuntimeConfig().public.toyMode)
// Toy 环境登录：走 B站 Toy SDK 的身份（仅昵称/头像/Toy 内标识，无 UID/令牌）
const { profile: toyProfile, isToyAuthed, login: toyLogin, logout: toyLogout } = useToyAuth()
const toyAccountLabel = computed(() => {
  const name = toyProfile.value?.nickname
  return name ? (name.length > 8 ? name.slice(0, 8) + '…' : name) : '登录'
})
const toyAccountTitle = computed(() =>
  isToyAuthed.value ? `B站账号：${toyProfile.value?.nickname || ''}` : '使用 B站账号登录（B站 App / 网页内）',
)

async function onToyAccountClick() {
  if (isToyAuthed.value) {
    $confirm({
      title: 'B站账号',
      message: `当前已用 B站账号「${toyProfile.value?.nickname || ''}」登录。退出后本机测评记录仍保留。`,
      confirmText: '退出登录',
      onConfirm: () => {
        toyLogout()
        $toast.success('已退出 B站账号', '完成')
      },
    })
    return
  }

  try {
    const profile = await toyLogin()
    mobileMenuOpen.value = false
    $toast.success(`已使用 B站账号「${profile.nickname}」登录`, '登录成功')
  } catch (error: any) {
    $toast.error(
      error?.message?.includes('SDK') ? '当前不在 B站 Toy 环境内，无法使用 B站账号登录' : '未能获取 B站账号信息，请稍后重试',
      '登录失败',
    )
  }
}
const { themeMode, setThemeMode, themeModeOptions, accent, setAccent, accentOptions } = useTheme()
const { fontScale, setFontScale, fontScaleOptions } = useFontScale()
const { fontFamily, setFontFamily, fontFamilyOptions } = useFontFamily()
const { fontWeight, setFontWeight, fontWeightOptions } = useFontWeight()
const { hanVariant, setHanVariant, hanVariantOptions } = useHanVariant()
const { motionMode, setMotionMode, motionModeOptions } = useA11yPrefs()

// 账号入口：登录状态由 plugins/cloud-sync.client.ts 在客户端刷新，
// 服务端首屏固定显示「登录」，避免 hydration 前后文案不一致
const auth = useAuth()
const accountLabel = computed(() => {
  if (auth.isAuthed.value) {
    const name = auth.user.value?.username
    return name ? (name.length > 8 ? name.slice(0, 8) + '…' : name) : '我的'
  }
  return auth.status.value === 'authed' ? '我的' : '登录'
})
const accountTitle = computed(() =>
  auth.isAuthed.value ? '我的账号与云端同步' : '登录后可在多平台共享测评记录',
)

// 内部测试访问凭证由服务端 /api/internal/auth 校验签发，客户端只负责展示密码框

// 滚动状态
const isScrolled = ref(false)
// 移动端菜单状态
const mobileMenuOpen = ref(false)
// 进度面板状态
const showProgressPanel = ref(false)
// 内部测试弹窗状态
const internalTestOpen = ref(false)
const internalPassword = ref('')
const passwordError = ref(false)
const passwordInput = ref<HTMLInputElement | null>(null)
const internalAuthSubmitting = ref(false)
// 偏好设置下拉状态（外观 + 主题配色 + 阅读偏好 + 无障碍合并为一个面板）
const prefOpen = ref(false)
const prefWrap = ref<HTMLElement | null>(null)
const accentLabel = (o: { label: string }) => (o.label.split(' · ')[0] as string) || o.label
const currentAccentColor = computed(() => accentOptions.find((o) => o.id === accent.value)?.color || '#5b8c9e')
const currentAccentLabel = computed(() => accentLabel(accentOptions.find((o) => o.id === accent.value) || { label: '天青' }))
const appearanceLabel = computed(
  () => themeModeOptions.find((o) => o.id === themeMode.value)?.label || '跟随系统',
)
const currentFontScaleLabel = computed(
  () => fontScaleOptions.find((o) => o.id === fontScale.value)?.label || '标准',
)

const togglePrefPanel = () => {
  prefOpen.value = !prefOpen.value
  if (prefOpen.value) {
    showProgressPanel.value = false
    mobileMenuOpen.value = false
  }
}

// 打开内部测试弹窗
const openInternalTest = () => {
  // 7 天内输过密码（已签发 internal_authed 令牌）则直接进入，无需重复输入
  const token = useCookie('internal_authed').value
  if (typeof token === 'string' && token.includes('.')) {
    internalTestOpen.value = false
    mobileMenuOpen.value = false
    router.push('/exam')
    return
  }
  internalPassword.value = ''
  passwordError.value = false
  internalTestOpen.value = true
  nextTick(() => passwordInput.value?.focus())
}

// 关闭内部测试弹窗
const closeInternalTest = () => {
  internalTestOpen.value = false
}

// 提交密码：交由服务端校验并签发访问凭证
const submitInternalPassword = async () => {
  if (internalAuthSubmitting.value) return
  internalAuthSubmitting.value = true
  passwordError.value = false
  try {
    await $fetch(apiUrl('/api/internal/auth'), {
      method: 'POST',
      body: { password: internalPassword.value },
    })
    internalTestOpen.value = false
    mobileMenuOpen.value = false
    router.push('/exam')
  } catch (e: any) {
    passwordError.value = true
    $toast.error(e?.data?.detail || e?.data?.statusMessage || '密码错误，请重试', '内部测试')
  } finally {
    internalAuthSubmitting.value = false
  }
}

// 未完成测评数据
const unfinishedTestsList = ref<Array<{ id: string; title: string; completed: number; total: number }>>([])
const hasUnfinishedTests = computed(() => unfinishedTestsList.value.length > 0)
const unfinishedCount = computed(() => unfinishedTestsList.value.length)

// 检查当前路由是否激活
const isActive = (path: string) => {
  return route.path === path
}

// 返回首页
const goHome = () => {
  router.push('/')
}

// 切换移动端菜单
const toggleMobileMenu = () => {
  mobileMenuOpen.value = !mobileMenuOpen.value
  if (mobileMenuOpen.value) {
    showProgressPanel.value = false
    prefOpen.value = false
  }
}

// 继续测评
const continueTest = (testId: string) => {
  // 关闭面板
  mobileMenuOpen.value = false
  showProgressPanel.value = false

  const answerStore = useAnswerStore()

  answerStore.setCurrentTest(testId)

  router.push(`/test/${testId}`)

  $toast.info('正在加载您的进度...', '继续测评')
}

// 清空所有进度
const clearAllProgress = () => {
  if (typeof window === 'undefined') return

  $confirm({
    title: '确认清空',
    message: '确定要清空所有测评的进度吗？此操作不可恢复。',
    onConfirm: () => {
      const keys = Object.keys(sessionStorage)
      let clearedCount = 0
      keys.forEach(key => {
        if (!key.startsWith('test_')) return
        // 进度相关键：作答、实际题量、以及多维量表的模式/种子
        const isProgressKey =
          key.endsWith('_answers') || key.endsWith('_total') ||
          key.endsWith('_mode') || key.endsWith('_seed')
        if (isProgressKey) sessionStorage.removeItem(key)
        if (key.endsWith('_answers')) clearedCount++
      })
      // 立即清空本地列表
      unfinishedTestsList.value = []
      // 触发自定义事件，通知首页刷新
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('clearAllProgress'))
      }
      $toast.success(`已清空 ${clearedCount} 个测评的进度`, '完成')
      showProgressPanel.value = false
    }
  })
}

// 加载未完成的测评
const loadUnfinishedTests = async () => {
  if (typeof window === 'undefined') return

  try {
    const testList = ((await $fetch<any>(apiUrl('/api/tests/list')))?.data) || []

    const unfinished: Array<{ id: string; title: string; completed: number; total: number }> = []

    for (const test of testList) {
      try {
        const saved = sessionStorage.getItem(`test_${test.id}_answers`)
        if (saved) {
          const answers = JSON.parse(saved)
          const completed = Object.keys(answers).length
          // 分母优先用答题页写入的实际题量（多维量表随模式为 20/45/65/105；含选答的 number 题也会排除），
          // 取不到时回退到列表里的固定题数
          const storedTotal = Number(sessionStorage.getItem(`test_${test.id}_total`))
          const total = Number.isFinite(storedTotal) && storedTotal > 0 ? storedTotal : test.questionsCount
          if (completed > 0 && completed <= total) {
            unfinished.push({
              id: test.id,
              title: test.title,
              completed,
              total
            })
          }
        }
      } catch (e) {
        console.error(`加载测评 ${test.id} 进度失败`, e)
      }
    }

    unfinishedTestsList.value = unfinished
  } catch (error) {
    console.error('获取测评列表失败', error)
  }
}

onMounted(() => {
  window.addEventListener('scroll', () => {
    isScrolled.value = window.scrollY > 10
  })
  loadUnfinishedTests()

  // 监听 storage 事件
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('test_') && e.key.endsWith('_answers')) {
      loadUnfinishedTests()
    }
  })

  // 监听清空全部事件
  window.addEventListener('clearAllProgress', () => {
    loadUnfinishedTests()
  })

  // 监听刷新进度事件
  window.addEventListener('refreshProgress', () => {
    loadUnfinishedTests()
  })

  // 点击其他地方关闭进度面板
  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as HTMLElement
    if (!target.closest('.relative') && !target.closest('.md\\:hidden')) {
      showProgressPanel.value = false
    }
    if (prefWrap.value && !prefWrap.value.contains(target)) {
      prefOpen.value = false
    }
  }
  document.addEventListener('click', handleClickOutside)

  onUnmounted(() => {
    window.removeEventListener('scroll', () => { })
    window.removeEventListener('storage', () => { })
    window.removeEventListener('clearAllProgress', () => { })
    window.removeEventListener('refreshProgress', () => { })
    document.removeEventListener('click', handleClickOutside)
  })
})

// 监听路由变化，关闭菜单并刷新进度
watch(() => route.path, () => {
  mobileMenuOpen.value = false
  showProgressPanel.value = false
  prefOpen.value = false
  // 路由变化时刷新进度
  loadUnfinishedTests()
})

// 暴露方法给父组件
defineExpose({
  refreshProgress: loadUnfinishedTests
})
</script>

<style scoped>
/* Win98 三连标题按钮默认隐藏，仅在 html[data-accent="win98"] 下由全局 CSS 打开 */
.win98-caption {
  display: none;
}

/* 移动端菜单：fixed 覆盖层 + 自身滚动。导航是 sticky，菜单若用 absolute 会钉在视口，
   内容超过一屏时底部选项永远滑不到；win98 主题的全局规则会把 top 覆盖为 30px */
.mobile-menu-panel {
  position: fixed;
  top: 4rem;
  left: 0;
  right: 0;
  /* 不用 bottom:0——带 backdrop-filter 的主题会让 nav 成为 fixed 的包含块，
     bottom 会相对 64px 高的 nav 解析把菜单压成 0；显式视口高度不受影响 */
  height: calc(100vh - 4rem);
  height: calc(100dvh - 4rem);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

.nav-link {
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-radius: 0.5rem;
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 200ms;
  color: var(--text-secondary);
}

.nav-link:hover {
  background-color: var(--primary-light);
  color: var(--primary);
}

.nav-link.active {
  color: var(--primary);
  font-weight: var(--fw-semibold);
  background-color: var(--primary-light);
}

.mobile-nav-link {
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-radius: 0.5rem;
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 200ms;
  color: var(--text-secondary);
}

.mobile-nav-link:hover {
  background-color: var(--primary-light);
  color: var(--primary);
}

.mobile-nav-link.mobile-active {
  color: var(--primary);
  font-weight: var(--fw-semibold);
  background-color: var(--primary-light);
}

/* 内部测试入口按钮 */
.internal-test-entry {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.8125rem;
  font-weight: var(--fw-medium);
  color: var(--text-muted);
  border: 1px dashed var(--primary-light);
  background: none;
  cursor: pointer;
  transition: all 0.2s;
}

.internal-test-entry:hover {
  color: var(--primary);
  background-color: var(--primary-light);
  border-color: var(--primary);
}

/* 内部测试密码弹窗 */
.internal-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--overlay-bg, rgba(58, 53, 64, 0.5));
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(4px);
}

.internal-modal-card {
  background-color: var(--card-bg);
  border-radius: 16px;
  padding: 24px;
  width: 100%;
  max-width: 380px;
  display: flex;
  gap: 16px;
  box-shadow: var(--shadow-xl);
  animation: internal-modal-in 0.3s ease;
}

.internal-modal-icon {
  font-size: 1.75rem;
  flex-shrink: 0;
}

.internal-modal-body {
  flex: 1;
}

.internal-modal-title {
  font-size: 1.125rem;
  font-weight: var(--fw-semibold);
  color: var(--text);
  margin-bottom: 8px;
}

.internal-modal-message {
  font-size: 0.875rem;
  color: var(--text-secondary);
  line-height: 1.5;
  margin-bottom: 16px;
}

.internal-modal-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--primary-light);
  background-color: var(--bg);
  color: var(--text);
  font-size: 0.875rem;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.internal-modal-input:focus {
  border-color: var(--primary);
}

.internal-modal-error {
  margin-top: 8px;
  font-size: 0.8125rem;
  color: var(--warning-text);
}

.internal-modal-buttons {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 16px;
}

.internal-modal-btn {
  padding: 8px 20px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: var(--fw-medium);
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.internal-modal-btn-confirm {
  background-color: var(--primary);
  color: white;
}

.internal-modal-btn-confirm:hover {
  background-color: var(--primary-dark);
}

.internal-modal-btn-cancel {
  background-color: var(--bg);
  color: var(--text-secondary);
}

.internal-modal-btn-cancel:hover {
  background-color: var(--primary-light);
}

.internal-modal-close {
  background: none;
  border: none;
  font-size: 1.125rem;
  cursor: pointer;
  color: var(--text-muted);
  padding: 4px;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.internal-modal-close:hover {
  background-color: var(--bg);
  color: var(--text);
}

@keyframes internal-modal-in {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.internal-fade-enter-active,
.internal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.internal-fade-enter-from,
.internal-fade-leave-to {
  opacity: 0;
}

.internal-fade-enter-active .internal-modal-card,
.internal-fade-leave-active .internal-modal-card {
  transition: transform 0.3s ease;
}

.internal-fade-enter-from .internal-modal-card {
  transform: translateY(-20px);
}

.internal-fade-leave-to .internal-modal-card {
  transform: translateY(-20px);
}

</style>
