<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { useDark } from '@vueuse/core'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Branches from './components/Branches.vue'
import SiteHeader from './components/SiteHeader.vue'

const route = useRoute()
const dark = useDark()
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
    <SiteHeader v-model:dark="dark" />
    <RouterView v-if="route.meta.standalone" />
    <main v-else :key="route.path" class="reader">
      <header v-if="route.meta.title" class="article-title">
        <h1>{{ route.meta.title }}</h1>
        <time v-if="route.meta.date">{{ route.meta.date }}</time>
      </header>
      <RouterView />
      <RouterLink v-if="route.path !== '/'" class="parent-link" :to="parent">
        <span>&gt;</span> cd ..
      </RouterLink>
      <footer>© endlernal</footer>
    </main>
  </div>
</template>
