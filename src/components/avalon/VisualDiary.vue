<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { computed, onMounted, ref } from 'vue'
import { diary } from '../../data/avalon'
import AvalonDialog from './AvalonDialog.vue'

const selected = ref(0)
const current = computed(() => diary[selected.value])
const expanded = ref(false)
const now = ref<Date>()
function tick() {
  now.value = new Date()
}
onMounted(tick)
useIntervalFn(tick, 30000)
const stamp = computed(() => {
  if (!current.value.date)
    return ''
  const date = new Date(current.value.date)
  const month = date.toLocaleString('en-US', { month: 'short' })
  // Keep static rendering and the first hydration pass independent of the clock.
  if (now.value && date.getFullYear() !== now.value.getFullYear())
    return `${date.getFullYear()}/${month}`
  if (date.toDateString() === now.value?.toDateString())
    return date.toTimeString().slice(0, 5)
  return `${month} ${date.getDate()}`
})

function step(delta: number, event?: KeyboardEvent) {
  selected.value = (selected.value + delta + diary.length) % diary.length
  const dots = (event?.target as HTMLElement | undefined)?.closest('.dots')
  dots?.querySelectorAll('button')[selected.value]?.focus()
}

let start: PointerEvent | undefined
let swiped = false
function begin(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0)
    return
  start = event
  swiped = false
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)
}

function finish(event: PointerEvent) {
  if (start?.pointerId !== event.pointerId)
    return
  const dx = event.clientX - start.clientX
  const dy = event.clientY - start.clientY
  start = undefined
  swiped = Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.35)
  if (swiped) {
    step(dx < 0
      ? 1
      : -1)
  }
}

function open(event: MouseEvent) {
  if (!swiped || !event.detail)
    expanded.value = true
}

function drift(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.buttons)
    return
  const frame = event.currentTarget as HTMLElement
  frame.style.setProperty('--x', `${(0.5 - event.offsetX / frame.clientWidth) * 2.8}%`)
  frame.style.setProperty('--y', `${(0.5 - event.offsetY / frame.clientHeight) * 2.8}%`)
}
</script>

<template>
  <figure
    aria-label="图像日记" aria-roledescription="轮播图"
    @keydown.left.prevent="step(-1, $event)" @keydown.right.prevent="step(1, $event)"
  >
    <div class="frame">
      <button
        class="picture" :aria-label="`${current.title}，放大图片，${current.alt}`" aria-haspopup="dialog"
        @pointerdown="begin" @pointerup="finish" @pointercancel="start = undefined"
        @pointermove="drift" @click="open"
      >
        <span class="drift">
          <Transition name="develop">
            <img :key="current.image" class="slide" :src="current.image" :alt="current.alt" draggable="false" fetchpriority="high">
          </Transition>
        </span>
        <span class="binder" />
        <span class="photo-title" lang="en">{{ current.title }}</span>
      </button>
      <div class="dots">
        <button
          v-for="(item, i) in diary" :key="item.title" :aria-label="`第 ${i + 1} 张，${item.title}`"
          :aria-pressed="selected === i" @click="selected = i"
        />
      </div>
    </div>
    <figcaption aria-live="polite" aria-atomic="true">
      <time v-if="stamp" :datetime="current.date">{{ stamp }}</time>
      <button class="caption" :title="current.caption" aria-haspopup="dialog" @click="expanded = true">
        {{ current.caption }}
      </button>
      <a href="/gallery" target="_blank" rel="noopener" aria-label="More 更多，打开相册（新窗口）">
        More <span>更多</span><img src="../../../design/first-screen/assets/imgArrowUpRight.svg" alt="">
      </a>
    </figcaption>
    <AvalonDialog v-if="expanded" photo label="照片预览" @close="expanded = false">
      <div class="viewer" @pointerdown="begin" @pointerup="finish" @pointercancel="start = undefined">
        <Transition name="develop">
          <img :key="current.image" :src="current.image" :alt="current.alt" draggable="false">
        </Transition>
      </div>
      <div class="legend">
        <p aria-live="polite" aria-atomic="true">
          <time v-if="stamp" :datetime="current.date">{{ stamp }}</time>{{ current.caption }}
        </p>
        <div class="dots">
          <button
            v-for="(item, i) in diary" :key="item.title" :aria-label="`第 ${i + 1} 张，${item.title}`"
            :aria-pressed="selected === i" @click="selected = i"
          />
        </div>
      </div>
    </AvalonDialog>
  </figure>
</template>

<style scoped>
figure { width: 54.4rem; margin-right: 5.7rem }
.frame {
  border-radius: 1.3rem;
  overflow: hidden;
  box-shadow: 0 .3rem .7rem -.2rem #18162430, 0 1.2rem 2.6rem -.7rem #31283542;
  position: relative;
  isolation: isolate;
  background: #c7c4c5;
}
.picture, .viewer { position: relative; display: block; width: 100%; touch-action: pan-y pinch-zoom; user-select: none }
.picture { aspect-ratio: 544 / 342; cursor: zoom-in }
.picture > *, .viewer img { pointer-events: none }
.drift, .slide, .picture::after, .viewer img { position: absolute; inset: 0 }
.slide, .viewer img { width: 100%; height: 100%; object-fit: cover }
.picture::after {
  content: '';
  background: linear-gradient(transparent, #20223402 43%, #14213657 79%, #10192861), #edd6c621;
  box-shadow: inset 0 0 0 1px #6c574d26;
}
.binder {
  position: absolute;
  left: 1.95rem;
  top: 2.05rem;
  width: 3.1rem;
  height: 3.1rem;
  background:
    url('../../../design/first-screen/assets/img4.svg') center / contain no-repeat,
    url('../../../design/first-screen/assets/img3.svg') .4rem .3rem / 2.2rem no-repeat;
  z-index: 1;
}
.photo-title {
  position: absolute;
  left: 3rem;
  bottom: 2.4rem;
  font: 4.664rem/6.6rem Bodoni,serif;
  color: #fffcfa6b;
  -webkit-text-stroke: .11rem #fffcfa;
  letter-spacing: -.088rem;
  z-index: 1;
}
.dots { display: flex; flex-shrink: 0 }
.frame .dots { position: absolute; right: 2.5rem; bottom: 3rem; z-index: 1 }
.dots button { display: grid; place-items: center; width: 3.3rem; height: 4.2rem }
.dots button::after { content: ''; width: 2.7rem; height: .4rem; background: #ffffff86; border-radius: .3rem; box-shadow: 0 .1rem .3rem #10192866 }
.dots [aria-pressed=true]::after { background: white }
.frame button:focus-visible { outline-color: white; outline-offset: -4px; border-radius: .8rem }
figcaption, figcaption a, .legend { display: flex; align-items: center }
figcaption { margin-top: .6rem; min-height: 3.8rem; gap: 1.3rem; font: 1.7rem var(--song); color: var(--caption) }
figcaption::before { content: ''; height: 2.6rem; width: 1px; flex: none; background: var(--line) }
time { font: 500 1.6rem Inter, sans-serif; white-space: nowrap }
time::after { content: '·'; color: var(--muted); margin-left: 1.3rem }
.caption { letter-spacing: .1rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 26.9rem; text-align: left }
figcaption a { font: 600 2rem Cormorant, serif; gap: .7rem; margin-left: auto; flex: 0 0 11.9rem; justify-content: center; color: var(--blue); min-height: 3.8rem }
figcaption span { font: max(12px,1.4rem) var(--song) }
figcaption img { width: 1.6rem }
.viewer { height: min(75dvh, 960px); cursor: grab }
.viewer:active { cursor: grabbing }
.viewer img { object-fit: contain }
.legend { margin-top: 14px; justify-content: space-between; gap: 18px }
.legend time { margin-right: 1.3rem; font-size: 14px }
.legend time::after { color: inherit }
.legend .dots button { width: 36px; height: 42px }
@media (prefers-reduced-motion: no-preference) {
  .develop-enter-active, .develop-leave-active { transition: opacity .42s ease }
  .develop-enter-from, .develop-leave-to { opacity: 0 }
  .dots button::after, figcaption img { transition: transform .24s var(--ease) }
  .dots button:hover::after { transform: scaleY(1.6) }
  figcaption a:is(:hover, :focus-visible) img { transform: translate(.2rem, -.2rem) }
  @media (hover: hover) and (pointer: fine) {
    .drift { transition: transform .65s var(--ease) }
    .picture:hover .drift { transform: scale(1.04) translate(var(--x,0),var(--y,0)) }
  }
}
@media (max-width: 990px) {
  figure { margin: 0; width: min(100%, 60rem) }
}
@media (max-width: 680px) {
  .photo-title { left: 5%; bottom: 6%; font-size: min(7.4vw, 42px); line-height: 1.4 }
  .frame { border-radius: 12px }
  .frame .dots { right: 4%; bottom: 5% }
  .frame .dots button { width: clamp(26px,8vw,38px); height: 42px }
  .dots button::after { width: 78%; height: 3px }
  .binder { width: 26px; height: 26px; left: 4%; top: 6%; background-size: contain, 70%; background-position: center }
  figcaption { font-size: 14px; gap: 8px; min-height: 40px }
  figcaption a { flex-basis: auto; font-size: 17px; gap: 4px; min-height: 40px }
  figcaption span { font-size: 12px }
  time { font-size: 13px }
  time::after { margin-left: 8px }
  .legend { flex-direction: column; gap: 4px; text-align: center; font-size: 14px }
  .viewer { height: 68dvh }
}
@media (max-height: 500px) {
  .viewer { height: 60dvh }
}
</style>
