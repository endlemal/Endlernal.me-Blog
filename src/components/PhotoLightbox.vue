<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { diary } from '../data/avalon'
import { paintAtmosphere } from './photoAtmosphere'

const { photos = diary } = defineProps<{ photos?: { image: string, filename: string, alt: string }[] }>()
defineEmits<{ close: [] }>()
const selected = defineModel<number>({ required: true })
const current = computed(() => photos[selected.value])
const dialog = useTemplateRef('dialog')
const base = useTemplateRef('base')
const incoming = useTemplateRef('incoming')
let fade: Animation | undefined
let ready = false

onMounted(() => {
  dialog.value?.showModal()
  dialog.value?.focus({ preventScroll: true })
})

function step(delta: number) {
  selected.value = (selected.value + delta + photos.length) % photos.length
}

// The small canvases retain the whole frame, including corners lost by object-fit: cover.
function illuminate(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  const layer = incoming.value
  const back = base.value?.getContext('2d')
  const front = layer?.getContext('2d', { willReadFrequently: true })
  // An in-flight image can finish loading after the dialog has been dismissed.
  if (!layer || !back || !front || !image.complete || !image.naturalWidth)
    return

  // Capture the current blend before interrupting a fade, even on rapid swipes.
  if (ready) {
    back.globalAlpha = Number(getComputedStyle(layer).opacity)
    back.drawImage(layer, 0, 0)
    back.globalAlpha = 1
  }
  fade?.cancel()
  paintAtmosphere(front, image)
  if (ready && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    fade = layer.animate([
      { opacity: 0 },
      { opacity: 1 },
    ], { duration: 450, easing: 'ease' })
  }
  ready = true
}

let start: PointerEvent | undefined
function begin(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0)
    return
  start = event
  const stage = event.currentTarget as HTMLElement
  stage.setPointerCapture(event.pointerId)
}

function finish(event: PointerEvent) {
  if (event.pointerId !== start?.pointerId)
    return
  const dx = event.clientX - start.clientX
  const dy = event.clientY - start.clientY
  start = undefined
  if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.35)) {
    step(dx < 0
      ? 1
      : -1)
  }
  else if (Math.hypot(dx, dy) < 8) {
    dialog.value?.close()
  }
}
</script>

<template>
  <dialog
    ref="dialog" class="photo-lightbox" aria-label="照片预览" aria-keyshortcuts="ArrowLeft ArrowRight Escape"
    @keydown.left.stop.prevent="step(-1)" @keydown.right.stop.prevent="step(1)" @close="$emit('close')"
  >
    <div class="ambient" aria-hidden="true">
      <canvas ref="base" width="96" height="96" />
      <canvas ref="incoming" width="96" height="96" />
    </div>
    <div class="grain" aria-hidden="true" />
    <div
      class="stage"
      @pointerdown="begin" @pointerup="finish" @pointercancel="start = undefined"
    >
      <img :src="current.image" :alt="current.alt" draggable="false" @load="illuminate">
    </div>
    <div class="toolbar">
      <button aria-label="关闭照片" title="返回 (Esc)" @click="dialog?.close()">
        <i class="i-lucide-arrow-left" aria-hidden="true" />
      </button>
      <i class="i-lucide-image" aria-hidden="true" />
      <span class="filename" :title="current.filename" aria-live="polite">{{ current.filename }}</span>
      <button aria-label="上一张" title="上一张 (←)" @click="step(-1)">
        <i class="i-lucide-chevron-left" aria-hidden="true" />
      </button>
      <span class="count" aria-live="polite">{{ selected + 1 }} <span>/</span> {{ photos.length }}</span>
      <button aria-label="下一张" title="下一张 (→)" @click="step(1)">
        <i class="i-lucide-chevron-right" aria-hidden="true" />
      </button>
    </div>
    <div v-if="$slots.default" class="details">
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
:global(html:has(.photo-lightbox[open])) { overflow: hidden }
.photo-lightbox {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: none;
  overflow: hidden;
  overscroll-behavior: contain;
  color: white;
  background: #101215;
  font: 16px/1.5 Inter, system-ui, sans-serif;
}
.photo-lightbox[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
}
.photo-lightbox::backdrop { background: #101215 }
.ambient, .ambient canvas, .grain { position: absolute; inset: 0 }
.ambient {
  transform: scale(1.25);
  filter: blur(min(80px, 12vmin)) brightness(.56) saturate(1.35);
}
.ambient canvas { width: 100%; height: 100% }
.grain { background: url('../assets/grain.svg') repeat; opacity: .03; pointer-events: none }
.stage {
  position: relative;
  grid-row: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pinch-zoom;
  user-select: none;
  cursor: zoom-out;
}
.stage img {
  display: block;
  max-width: min(94vw, 768px);
  max-height: min(90dvh, 100%);
  pointer-events: none;
}
.toolbar {
  position: relative;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: calc(8px + env(safe-area-inset-top)) 24px 8px;
  letter-spacing: -.025em;
}
.toolbar i { font-size: 21px; flex: none }
.toolbar button {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
}
.toolbar button:is(:hover, :focus-visible) { background: #ffffff1c; backdrop-filter: blur(12px) }
.toolbar button:focus-visible { outline-color: white; outline-offset: -2px }
.filename { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.count { letter-spacing: 0; opacity: .85; font-size: 14px; font-variant-numeric: tabular-nums; white-space: nowrap }
.count span { opacity: .6; margin: 0 3px }
.details {
  position: relative;
  grid-row: 3;
  width: min(92vw, 960px);
  min-height: 60px;
  margin: auto;
  padding-block: 8px calc(8px + env(safe-area-inset-bottom));
}
.photo-lightbox:not(:has(.details)) { grid-template-rows: auto minmax(0, 1fr) min(60px, 9dvh) }
@media (max-width: 740px), (max-height: 550px) {
  .toolbar { padding-inline: 6px; gap: 4px; font-size: 14px }
  .toolbar > i { font-size: 17px; margin-right: 4px }
  .count { font-size: 13px }
  .stage img { max-width: 100vw }
}
</style>
