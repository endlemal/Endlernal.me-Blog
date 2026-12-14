<script setup lang="ts">
import { nextTick } from 'vue'

// Bind the public SVG URL so Vite keeps the external fragment reference.
const catPath = '/favicon.svg#cat'
const dark = defineModel<boolean>('dark', { required: true })
const linsheng = defineModel<boolean>('linsheng', { required: true })
const sections = [
  { to: '/', name: 'Camelot', label: '主页' },
  { to: '/avalon', name: 'Avalon', label: '花园' },
  { to: '/posts', name: 'Blog', label: '手记' },
]

function redrawCat(event: MouseEvent) {
  const logo = event.currentTarget as HTMLAnchorElement
  const animations = logo.querySelector('svg')?.getAnimations()
  const drawing = animations?.find(animation => animation instanceof CSSAnimation && animation.animationName === 'draw-cat')
  if (drawing?.playState === 'finished')
    drawing.currentTime = 0
}

let switching = false

async function switchLayout() {
  if (switching)
    return
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    linsheng.value = !linsheng.value
    return
  }
  switching = true
  document.documentElement.classList.add('switch-layout')
  try {
    const transition = document.startViewTransition(async () => {
      linsheng.value = !linsheng.value
      await nextTick()
      await document.fonts.ready
    })
    await transition.finished
  }
  finally {
    switching = false
    document.documentElement.classList.remove('switch-layout')
  }
}

async function toggle(event: MouseEvent) {
  if (switching)
    return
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
  try {
    await transition.ready
  }
  catch {
    // Another navigation may have skipped the animation.
    return
  }
  document.documentElement.animate({
    clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
  }, { duration: 400, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' })
}
</script>

<template>
  <header class="site-header">
    <RouterLink class="signature" to="/" title="Camelot · 主页" aria-label="endlernal 首页" @mouseenter="redrawCat">
      <svg viewBox="0 0 1024 1024" aria-hidden="true">
        <use :href="catPath" />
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
      <button
        v-if="$route.meta.standalone" class="layout-toggle" type="button"
        :aria-label="linsheng ? 'avalon布局' : '林笙布局'" :aria-pressed="linsheng"
        :title="linsheng ? '切换到 Avalon 布局' : '切换到林笙布局'" @click="switchLayout"
      >
        <span aria-hidden="true" />
      </button>
    </nav>
  </header>
</template>
