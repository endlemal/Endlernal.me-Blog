<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import london from '../../assets/diary/aron-van-de-pol-tZDtyUrYrFU-unsplash.jpg'
import { diary } from '../../data/avalon'
import { paintAtmosphere } from '../photoAtmosphere'
import PhotoLightbox from '../PhotoLightbox.vue'

const selected = ref(diary.findIndex(photo => photo.image === london))
const expanded = ref(false)
const ambient = ref(true)
const backdrop = useTemplateRef('backdrop')
const subject = useTemplateRef('subject')
const photo = computed(() => diary[selected.value] ?? {
  image: london,
  title: 'Westminster',
  alt: '伦敦威斯敏斯特桥上的红色巴士',
})

function paint() {
  const image = subject.value
  const ctx = backdrop.value?.getContext('2d', { willReadFrequently: true })
  if (ctx && image?.complete && image.naturalWidth)
    paintAtmosphere(ctx, image)
}

// A cached image can finish loading before the static article hydrates.
onMounted(paint)
</script>

<template>
  <figure class="example">
    <button class="scene" :disabled="selected < 0" aria-label="打开灯箱预览" aria-haspopup="dialog" @click="expanded = true">
      <img class="blurred" :src="photo.image" alt="">
      <canvas ref="backdrop" width="96" height="96" :class="{ active: ambient }" aria-hidden="true" />
      <img ref="subject" class="subject" :src="photo.image" :alt="photo.alt" @load="paint">
    </button>
    <figcaption>
      <span lang="en">{{ photo.title }}</span>
      <div role="group" aria-label="切换灯箱背景">
        <button :aria-pressed="!ambient" @click="ambient = false">
          直接模糊
        </button>
        <button :aria-pressed="ambient" @click="ambient = true">
          提取光色
        </button>
      </div>
    </figcaption>
    <PhotoLightbox v-if="expanded" v-model="selected" @close="expanded = false" />
  </figure>
</template>

<style scoped>
.example { margin: 1.6em 0 2em; container-type: inline-size }
.scene {
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1470 / 695;
  background: #101215;
  cursor: zoom-in;
  border-radius: 6px;
}
.scene:disabled { cursor: default }
.blurred, canvas {
  position: absolute;
  width: 100%;
  height: 100%;
  inset: 0;
  transform: scale(1.25);
  filter: blur(5.44cqw) brightness(.42) saturate(1.35);
}
canvas { filter: blur(5.44cqw) brightness(.56) saturate(1.35); opacity: 0 }
canvas.active { opacity: 1 }
@media (prefers-reduced-motion: no-preference) {
  canvas { transition: opacity .45s ease }
}
.subject { position: relative; max-width: 52.25cqw; max-height: 39cqw }
figcaption { display: flex; align-items: center; justify-content: space-between; margin-top: 9px; color: var(--muted); font-size: 14px }
figcaption span { font: italic 15px Georgia, serif }
figcaption div { display: flex; gap: 1.3em }
figcaption button { line-height: 38px; border-bottom: 1px solid transparent }
figcaption button:hover, figcaption [aria-pressed=true] { color: var(--ink); border-color: currentColor }
@container (max-width: 400px) {
  .scene { aspect-ratio: 1.6 }
  .subject { max-width: 63cqw; max-height: 52cqw }
  figcaption div { gap: 12px }
}
</style>
