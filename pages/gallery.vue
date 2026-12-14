<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { ref } from 'vue'
import PhotoLightbox from '../src/components/PhotoLightbox.vue'
import { diary } from '../src/data/avalon'
import { photographs } from '../src/data/photographs'

const photos = [
  ...photographs.map(photo => ({ ...photo, squarePosition: photo.position })),
  ...diary,
]

useHead({ title: 'Gallery · endlernal' })
const fullFrame = ref(false)
const expanded = ref(false)
const selected = ref(0)

function openPhoto(index: number) {
  selected.value = index
  expanded.value = true
}
</script>

<template>
  <section class="gallery" aria-label="相册">
    <button
      class="view-toggle" aria-label="完整画幅" :aria-pressed="fullFrame"
      :title="fullFrame ? '切换到方形网格' : '切换到完整画幅'" @click="fullFrame = !fullFrame"
    >
      <i :class="fullFrame ? 'i-lucide-layout-dashboard' : 'i-lucide-grid-3x3'" aria-hidden="true" />
    </button>
    <div class="photos" :class="{ 'full-frame': fullFrame }">
      <button v-for="(photo, index) in photos" :key="photo.image" aria-haspopup="dialog" :aria-label="`放大照片，${photo.alt}`" @click="openPhoto(index)">
        <img
          :src="photo.image" :alt="photo.alt" loading="lazy" decoding="async"
          :style="{ objectPosition: fullFrame ? undefined : photo.squarePosition }"
        >
      </button>
    </div>
    <p lang="en">
      <em>Visual Diary · Somewhere between here and there, we find ourselves.</em>
    </p>
    <PhotoLightbox v-if="expanded" v-model="selected" :photos="photos" @close="expanded = false" />
  </section>
</template>

<style scoped>
.gallery { grid-column: 1 / -1; min-width: 0 }
.view-toggle {
  position: absolute;
  top: calc(var(--header-height) - 10px);
  left: 24px;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 36px;
  height: 40px;
  border-radius: 50%;
  font-size: 19px;
  color: var(--muted);
  opacity: .6;
}
.view-toggle:is(:hover, :focus-visible) { color: var(--ink); background: #8881; opacity: 1 }
.photos {
  display: grid;
  grid-template-columns: repeat(var(--columns, 1), minmax(0, 1fr));
  gap: 22px 16px;
  max-width: 2000px;
  margin: auto;
}
.photos button { overflow: hidden; cursor: zoom-in }
.photos img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover }
.full-frame img { object-fit: contain }
.gallery p { max-width: 65ch; margin: 40px auto 0; color: var(--muted) }
@media (min-width: 640px) {
  .view-toggle { position: fixed }
}
@media (max-width: 639px) {
  .full-frame img { aspect-ratio: auto }
}
@media (min-width: 768px) {
  .photos { --columns: 2 }
}
@media (min-width: 1024px) {
  .photos { --columns: 3 }
}
@media (min-width: 1280px) {
  .photos { --columns: 4 }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .photos img { transition: transform .4s ease }
  .photos:not(.full-frame) button:hover img { transform: scale(1.035) }
}
</style>
