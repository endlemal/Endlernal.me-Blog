<script setup lang="ts">
import { ref } from 'vue'
import { shortcuts } from '../../data/avalon'
import AvalonDialog from './AvalonDialog.vue'

defineProps<{ linsheng: boolean }>()

const active = ref<typeof shortcuts[number]>()
</script>

<template>
  <section id="games" class="quick" aria-label="快捷入口">
    <h2 v-if="linsheng">
      <img src="../../assets/archive/links.svg" alt="">Quick Links
    </h2>
    <div class="links">
      <template v-for="link in shortcuts" :key="link.title">
        <a v-if="link.href?.startsWith('https://')" :href="link.href" target="_blank" rel="noopener">
          <img :src="link.icon" alt="">{{ link.title }}
        </a>
        <RouterLink v-else-if="link.href" :to="link.href">
          <img :src="link.icon" alt="">{{ link.title }}
        </RouterLink>
        <button v-else aria-haspopup="dialog" @click="active = link">
          <img :src="link.icon" alt="">{{ link.title }}
        </button>
      </template>
    </div>
    <AvalonDialog v-if="active" :label="active.title" @close="active = undefined">
      <div class="empty">
        <img :src="active.icon" alt="">
        <h3>{{ active.title }}</h3>
        <p>{{ active.empty }}</p>
      </div>
    </AvalonDialog>
  </section>
</template>

<style scoped>
.quick { grid-column: 3; width: max(100px, 12.5rem) }
.quick h2 { gap: .9rem; letter-spacing: .08rem }
.quick h2 img { width: 1.8rem }
.links {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  row-gap: .3rem;
  margin: .4rem .2rem 0;
}
.links > * {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: .3rem;
  height: max(40px, 5rem);
  font-size: max(12px, 1.3rem);
  letter-spacing: .045rem;
  border-radius: .8rem;
}
.links img { width: 2.7rem; height: 2.7rem; object-fit: contain }
.links > :nth-child(2) img { padding: .14rem .255rem }
.links > :nth-child(4) img { padding: .255rem .14rem .14rem }
.links > :is(:hover, :focus-visible) { background: var(--wash) }
.empty { text-align: center; width: min(238px, 65vw); margin: 14px auto }
.empty img { width: 40px; margin: 0 auto 16px }
.empty h3 { color: var(--ink); font: 22px/1.5 var(--song) }
.empty p { margin-top: 6px }
@media (prefers-reduced-motion:no-preference) {
  .links img { transition: transform .28s var(--ease) }
  .links > :is(:hover, :focus-visible) img { transform: translateY(-.3rem) }
}
@media (max-width: 680px) {
  .quick { width: 100% }
  .quick h2 { justify-content: center }
  .links { grid-template-columns: repeat(4, 1fr); margin: 10px auto 0; max-width: 400px }
  .links > * { gap: 6px; font-size: 14px; height: 64px }
  .links img { width: 28px; height: 28px }
}
</style>
