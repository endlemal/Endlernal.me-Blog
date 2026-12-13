<script setup lang="ts">
import { useHead } from '@unhead/vue'
import PostList from '../../src/components/PostList.vue'

useHead({ title: 'Blog · endlernal' })
</script>

<template>
  <section class="prose">
    <h1>Blog</h1>
    <PostList />
  </section>
</template>
