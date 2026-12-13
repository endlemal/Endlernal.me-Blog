<script setup lang="ts">
import { nextTick } from 'vue'

const dark = defineModel<boolean>('dark', { required: true })
const sections = [
  { to: '/', name: 'Camelot', label: '主页' },
  { to: '/avalon', name: 'Avalon', label: '花园' },
  { to: '/posts', name: 'Blog', label: '手记' },
]

async function toggle(event: MouseEvent) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dark.value = !dark.value
    return
  }
  const { clientX: x, clientY: y } = event
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const transition = document.startViewTransition(async () => {
    dark.value = !dark.value
    await nextTick()
  })
  await transition.ready
  document.documentElement.animate({
    clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
  }, { duration: 400, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' })
}
</script>

<template>
  <header class="site-header">
    <RouterLink class="signature" to="/" title="Camelot · 主页" aria-label="endlernal 首页">
      <svg width="48" height="48" viewBox="0 0 54 54" aria-hidden="true">
        <path d="M5 32C19 31 41 19 34 13C26 6 8 34 19 40C27 45 40 36 49 25M10 47L43 39" stroke="currentColor" fill="none" stroke-width="3.5" stroke-linecap="round" />
      </svg>
    </RouterLink>
    <nav aria-label="主导航">
      <RouterLink v-for="section in sections" :key="section.to" :to="section.to" class="nav-section">
        <span lang="en">{{ section.name }}</span>
        <span lang="zh-CN">{{ section.label }}</span>
      </RouterLink>
      <RouterLink to="/about" title="Endlernal · 我的" aria-label="我的">
        <i class="nav-icon user" aria-hidden="true" />
      </RouterLink>
      <RouterLink to="/gallery" title="Gallery · 相册" aria-label="相册">
        <i class="nav-icon camera" aria-hidden="true" />
      </RouterLink>
      <button type="button" aria-label="切换明暗主题" title="切换明暗主题" @click="toggle">
        <i class="nav-icon sun" aria-hidden="true" />
        <i class="nav-icon moon" aria-hidden="true" />
      </button>
    </nav>
  </header>
</template>
