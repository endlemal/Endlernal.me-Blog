<script setup lang="ts">
import { useRouter } from 'vue-router'

const { limit } = defineProps<{ limit?: number }>()
const posts = useRouter().getRoutes().filter(route => route.path.startsWith('/posts/') && route.meta.date).sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date))).slice(0, limit)

function year(index: number) {
  return String(posts[index]?.meta.date).slice(0, 4)
}
</script>

<template>
  <template v-for="(post, i) in posts" :key="post.path">
    <h2 v-if="!limit && year(i - 1) !== year(i)" class="year">
      {{ year(i) }}
    </h2>
    <RouterLink class="entry" :to="post.path">{{ post.meta.title }} <time>{{ post.meta.date }}</time></RouterLink>
  </template>
</template>
