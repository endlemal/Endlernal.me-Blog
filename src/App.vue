<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { useDark, useStorage } from '@vueuse/core'
import { computed, nextTick, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import avatar from './assets/author.jpg'
import Branches from './components/Branches.vue'
import SiteHeader from './components/SiteHeader.vue'

const route = useRoute()
const router = useRouter()
const dark = useDark()
const linsheng = useStorage('avalon-linsheng', false, undefined, { initOnMounted: true })

// Capture the reading page only once the lazy route is ready. Let Vue swap
// the pages inside the snapshot, without waiting for the fade to finish.
const unregister = router.beforeResolve((to, from) => {
  if (linsheng.value || !!to.meta.standalone === !!from.meta.standalone)
    return
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  if (!document.startViewTransition || !CSS.supports('selector(:active-view-transition-type(enter-photo))'))
    return

  const direction = to.meta.standalone ? 'enter-photo' : 'leave-photo'
  const committed = new Promise<void>((done) => {
    const stop = router.afterEach((target) => {
      if (target === to) {
        stop()
        done()
      }
    })
  })

  return new Promise<void>((resume) => {
    document.startViewTransition({
      types: [direction],
      async update() {
        resume()
        await committed
        await nextTick()
      },
    })
  })
})
onUnmounted(unregister)

const parent = computed(() => {
  if (route.meta.date)
    return '/posts'
  if (route.path.startsWith('/avalon/'))
    return '/avalon'
  return '/'
})
useHead(() => ({
  htmlAttrs: {
    lang: 'zh-CN',
  },
  title: route.meta.title
    ? `${route.meta.title} · endlernal`
    : 'endlernal',
}))
</script>

<template>
  <div class="site">
    <Branches v-if="route.path === '/'" />
    <SiteHeader v-model:dark="dark" v-model:linsheng="linsheng" />
    <RouterView v-if="route.meta.standalone" :linsheng="linsheng" />
    <main v-else :key="route.path" class="reader">
      <header v-if="route.meta.title" class="article-title">
        <h1>{{ route.meta.title }}</h1>
        <div v-if="route.meta.date" class="post-byline">
          <RouterLink to="/about" rel="author">
            <img :src="avatar" alt="" width="32" height="32">
            endlernal
          </RouterLink>
          <time :datetime="String(route.meta.date)">发布于 {{ route.meta.date }}</time>
        </div>
      </header>
      <RouterView />
      <RouterLink v-if="route.path !== '/'" class="parent-link" :to="parent">
        <span>&gt;</span> cd ..
      </RouterLink>
      <footer>© endlernal</footer>
    </main>
  </div>
</template>
