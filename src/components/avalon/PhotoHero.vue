<script setup lang="ts">
import { useDocumentVisibility, useElementVisibility, usePreferredReducedMotion, useSwipe } from '@vueuse/core'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { photographs } from '../../data/photographs'

const hero = useTemplateRef('hero')
const deck = useTemplateRef('deck')
const scene = useTemplateRef('scene')
const timer = useTemplateRef('timer')
const visible = useElementVisibility(hero)
// Once the reader scrolls into the next section, hold the current frame
// instead of starting a new slide while the photograph is receding.
const atTop = useElementVisibility(timer, { rootMargin: '64px 0px 0px', initialValue: true })
const page = useDocumentVisibility()
const motion = usePreferredReducedMotion()
const playing = ref<boolean>()
const autoplay = computed(() => playing.value ?? (atTop.value && motion.value !== 'reduce'))
const selected = ref(0)
const current = computed(() => photographs[selected.value])
const queue = computed(() => [
  ...photographs.slice(selected.value + 1),
  ...photographs.slice(0, selected.value),
])
const mapUrl = computed(() => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(current.value.map)}`)

// The first photo may arrive after the route transition on a slow connection.
function revealPhoto(event: Event) {
  if (selected.value === 0 && motion.value !== 'reduce' && event.target instanceof HTMLImageElement) {
    event.target.animate({
      opacity: [0, 1],
    }, { duration: 420, easing: 'ease-out' })
  }
}

// Capture the thumbnail before Vue reorders the queue. The expanding image
// keeps object-fit: cover throughout the change in aspect ratio.
const origin = ref<Record<string, string>>({})
function show(photo: typeof photographs[number]) {
  const frame = scene.value
  const cards = deck.value?.children
  if (!frame || !cards || photo === current.value)
    return
  const card = cards[queue.value.indexOf(photo)]
  const bounds = frame.getBoundingClientRect()
  const box = card?.getBoundingClientRect()
  const focused = card?.matches(':focus-visible')
  origin.value = box && box.left + box.width / 2 < bounds.right
    ? { '--start': `${box.top - bounds.top}px ${bounds.right - box.right}px ${bounds.bottom - box.bottom}px ${box.left - bounds.left}px` }
    : {}
  selected.value = photographs.indexOf(photo)
  if (focused)
    nextTick(() => deck.value?.querySelector('button')?.focus({ preventScroll: true }))
}

function step(delta: number) {
  show(photographs[(selected.value + delta + photographs.length) % photographs.length])
}

const { direction } = useSwipe(hero, {
  threshold: 48,
  onSwipeEnd() {
    if (direction.value === 'left' || direction.value === 'right') {
      step(direction.value === 'left'
        ? 1
        : -1)
    }
  },
})
</script>

<template>
  <section
    ref="hero" class="photo-hero" aria-label="旅行相册" aria-roledescription="轮播图"
    @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)"
  >
    <div ref="scene" class="scene" @load.capture.once="revealPhoto">
      <Transition name="unfold">
        <div :key="current.image" class="backdrop" :data-framing="current.framing" :class="{ expand: origin['--start'] }" :style="origin">
          <img :src="current.image" :alt="current.alt" :style="{ '--focus': current.position }" fetchpriority="high">
        </div>
      </Transition>
    </div>
    <div class="shade" />
    <div
      :key="selected" ref="timer" class="timer" :class="{ running: autoplay && visible && page === 'visible' }"
      aria-hidden="true" @animationend.self="step(1)"
    />
    <div class="story">
      <div :key="current.image" class="text" :aria-live="autoplay ? 'off' : 'polite'">
        <p class="city" lang="en">
          {{ current.city }}
        </p>
        <h1 lang="en">
          {{ current.title[0] }}<br>{{ current.title[1] }}
        </h1>
        <p class="caption">
          {{ current.caption }}
        </p>
      </div>
      <div class="actions">
        <a
          class="pin" :href="mapUrl" target="_blank" rel="noopener"
          :aria-label="`在地图上查看${current.place}`" :title="`在地图上查看${current.place}`"
        ><span aria-hidden="true">&#xf3c5;</span></a>
        <a class="explore" href="/gallery" target="_blank" rel="noopener">
          探索画廊 <img src="../../assets/avalon-hero/imgLucideArrowUpRight.svg" alt="">
        </a>
      </div>
    </div>
    <div class="album">
      <div class="album-head">
        <h2 lang="en">
          Photo Album
        </h2>
        <a href="/gallery" target="_blank" rel="noopener">
          More <span>更多</span><img src="../../assets/avalon-hero/imgArrowUpRight.svg" alt="">
        </a>
      </div>
      <div ref="deck" class="deck">
        <TransitionGroup name="slide">
          <button
            v-for="(photo, index) in queue" :key="photo.image" type="button" class="print"
            :tabindex="index === 0 ? 0 : -1" @click="show(photo)"
          >
            <img :src="photo.image" :style="{ objectPosition: photo.position }" alt="" draggable="false">
            <span class="location">
              <span lang="en">{{ photo.city }}</span>
              <small>{{ photo.cityZh }} · {{ photo.place }}</small>
            </span>
          </button>
        </TransitionGroup>
      </div>
      <div class="controls">
        <button type="button" class="arrow" aria-label="上一张照片" @click="step(-1)">
          <img src="../../assets/avalon-hero/imgChevronLeft.svg" alt="">
        </button>
        <button type="button" class="arrow" aria-label="下一张照片" @click="step(1)">
          <img src="../../assets/avalon-hero/imgChevronRight.svg" alt="">
        </button>
        <span class="track" />
        <button
          type="button" class="toggle" :aria-label="autoplay ? '暂停轮播' : '播放轮播'"
          :title="autoplay ? '暂停轮播' : '播放轮播'" @click="playing = !autoplay"
        >
          <i v-if="autoplay" class="i-lucide-pause" aria-hidden="true" />
          <i v-else class="i-lucide-play" aria-hidden="true" />
        </button>
        <span class="number">{{ String(selected + 1).padStart(2, '0') }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
@font-face { font-family: Bebas; src: url('../../assets/avalon-hero/bebas.woff2'); font-display: swap }
@font-face { font-family: PhotoSans; src: url('../../assets/avalon-hero/roboto.woff2'); font-display: swap }
@font-face { font-family: Location; src: url('../../assets/avalon-hero/location.woff2'); font-display: block }

.photo-hero {
  --gold: #ffae1c;
  --gap: clamp(14px, 1.67vw, 32px);
  --print: clamp(242px, 24.45vw, 47svh);
  --arrow: clamp(48px, min(5.14vw, 9.14svh), 84px);
  position: relative;
  isolation: isolate;
  overflow: clip;
  min-height: 100svh;
  display: grid;
  grid-template-columns: 36.05vw minmax(0, 1fr);
  align-items: end;
  padding: calc(var(--header-height) + 32px) 0 4.7svh 5%;
  color: white;
  font: 16px/1.5 PhotoSans, Inter, sans-serif;
  background: #1a2624;
  touch-action: pan-y pinch-zoom;
}
h1,h2,p { margin: 0 }
img { display: block }
button,a { -webkit-tap-highlight-color: transparent; touch-action: pan-y pinch-zoom }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 4px }
.scene,.backdrop,.shade { position: absolute; inset: 0; z-index: -3; pointer-events: none }
.backdrop { overflow: hidden }
.backdrop img,.print img { width: 100%; height: 100%; object-fit: cover; object-position: var(--focus, center) }
.backdrop[data-framing="landmark"] {
  background: radial-gradient(ellipse at 59% 29%, #ccd4ce, #7397aa 22%, #566440 51%, #243529 78%);
}
.backdrop[data-framing="landmark"] img { scale: 1.34; transform-origin: center bottom }
.backdrop[data-framing="portrait"] img { scale: 1.08; transform-origin: left 60% }
.shade {
  z-index: -1;
  background:
    linear-gradient(#040b16a1, #040b1678 54px, transparent 168px),
    linear-gradient(90deg,#05080c91,#05080c52 34%,#05080c1c 68%),
    linear-gradient(#05080c54,transparent 30%,#05080c29 55%,#05080c99);
}
.timer {
  position: absolute;
  inset: 0 0 auto;
  height: 4px;
  transform-origin: left;
  background: var(--gold);
  animation: elapse 8s linear both paused;
}
.timer.running { animation-play-state: running }
.photo-hero:has(.actions:focus-within, .deck :focus-visible) .timer { animation-play-state: paused }
@keyframes elapse { from { transform: scaleX(0) } }
.story { width: 97%; margin-bottom: .3svh; text-shadow: 0 2px 12px #0006 }
.city { font-size: clamp(17px, 1.53vw, 26px); line-height: 1.36 }
.city::before { content: ''; display: block; width: 25px; height: 5px; background: white; margin-bottom: 15px }
h1 { margin: 5px 0 10px; font: 400 min(7.92vw,14.1svh,148px)/.965 Bebas, sans-serif; letter-spacing: -.03em }
.caption { width: min(92%, 27em); min-height: 3.04em; font-size: clamp(14px, 1.02vw, 18px); line-height: 1.52; white-space: pre-line }
.actions,.actions a,.album-head,.album-head a,.controls { display: flex; align-items: center }
.actions { gap: 14px; margin-top: 21px }
.actions a { justify-content: center; height: 44px; border-radius: 30px; text-shadow: none }
.pin { width: 44px; background: var(--gold); color: #121a21; font: 21px/1 Location }
.explore { width: 144px; gap: 12px; background: #121a214a; border: 1px solid #fffc; font: 600 16px/1.5 var(--song); letter-spacing: 1.2px }
.album { --rail: calc(2 * var(--print) + var(--gap)); min-width: 0 }
.album-head {
  width: min(var(--rail), 92%);
  justify-content: space-between;
  margin-bottom: clamp(12px, 2.47svh, 24px);
  text-shadow: 0 1px 5px #000c;
}
.album-head h2 { font: 600 clamp(30px, 2.64vw, 48px)/44px Cormorant, serif; letter-spacing: -.6px }
.album-head a { gap: 7px; padding: 0 9px; height: 44px; font: 600 30px/1 Cormorant,serif }
.album-head a span { font: 14px/1 var(--song) }
.deck { display: flex; gap: var(--gap); position: relative }
.print {
  flex: none;
  position: relative;
  width: var(--print);
  aspect-ratio: 352 / 222;
  overflow: hidden;
  border-radius: 13px;
  box-shadow: 0 14px 26px -3px #0006;
  background: #1a2624;
}
.print img { position: absolute; inset: 0 }
.location {
  display: flex;
  flex-direction: column;
  justify-content: end;
  align-items: start;
  position: absolute;
  inset: 0;
  padding: 0 0 14px 20px;
  font: 600 clamp(22px, 1.81vw, 32px)/1.2 Cormorant,serif;
  text-shadow: 0 1px 5px #000b;
  background: linear-gradient(transparent 35%, #05080c66 70%, #05080ccc);
}
.location small { font: 500 clamp(13px, 1vw, 16px)/1.5 var(--song); letter-spacing: .05em }
.controls { width: 91.3%; margin-top: clamp(16px, 3.7svh, 36px); gap: 14px }
.arrow,.toggle { display: grid; place-items: center; border-radius: 50%; flex: none }
.arrow { width: var(--arrow); height: var(--arrow); border: 1px solid #ffffff80 }
.track { height: 1px; flex: 1; margin-left: 12px; background: #ffffff91 }
.toggle { width: 40px; height: 40px; font-size: 18px }
.number { font: 400 clamp(40px, 3.82vw, 68px)/1 Bebas,sans-serif; letter-spacing: -.5px }
@media (hover: hover) {
  .photo-hero:has(.actions:hover, .deck:hover) .timer { animation-play-state: paused }
  .arrow:hover,.explore:hover,.toggle:hover { background: #fff3; border-color: white }
  .album-head a:hover { text-decoration: underline; text-underline-offset: 4px }
  .pin:hover { background: #ffc65c }
  .print:hover img { scale: 1.045 }
}
@media (prefers-reduced-motion: no-preference) {
  .unfold-enter-active { z-index: -2; transition: opacity .55s ease }
  .unfold-enter-from { opacity: 0 }
  .expand.unfold-enter-active { animation: expand .8s cubic-bezier(.22,.72,.21,1) }
  .unfold-leave-active { transition: opacity .2s .6s }
  .unfold-leave-to { opacity: 0 }
  @keyframes expand { from { inset: var(--start); border-radius: 13px } }
  .text { animation: rise .55s ease-out }
  @keyframes rise { from { opacity: 0; transform: translateY(16px) } }
  .slide-move,.slide-enter-active { transition: transform .7s cubic-bezier(.22,.72,.21,1), opacity .45s }
  .slide-enter-from { opacity: 0; transform: translateX(45%) }
  .slide-leave-active { display: none }
  .print img { transition: scale .45s }
}
@media (max-width: 950px) and (orientation: portrait), (max-width: 740px) {
  .photo-hero {
    --print: min(62vw, 34svh);
    --arrow: 46px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-end;
    padding: calc(var(--header-height) + 20px) 0 max(20px, env(safe-area-inset-bottom)) 6%;
    gap: clamp(22px, 4svh, 48px);
  }
  .shade { background: linear-gradient(#040b16bc, #040b1629 23%, #05080c66 42%, #05080cd9),linear-gradient(90deg,#05080c48,transparent) }
  .backdrop[data-framing="portrait"] img {
    height: 54%;
    object-position: left center;
    scale: none;
    mask-image: linear-gradient(black 60%, transparent);
  }
  .story { margin: 0 }
  .city { font-size: 17px }
  .city::before { margin-bottom: 10px; height: 3px }
  h1 { font-size: min(17vw, 9svh); line-height: .94 }
  .caption { width: min(100%, 26em); font-size: 14px }
  .actions { margin-top: 16px }
  .album-head,.controls { width: 93.6% }
  .album-head { margin-bottom: 8px }
  .album-head h2 { font-size: 29px }
  .album-head a { padding: 0; font-size: 18px }
  .location { padding: 0 0 10px 14px; font-size: min(22px, var(--print) / 8) }
  .controls { gap: 10px; margin-top: 17px }
  .number { font-size: 37px }
  .track { margin-left: 4px }
}
@media (max-width: 360px), (max-height: 680px) {
  .caption { white-space: normal; text-wrap: balance }
}
@media (max-height: 650px) and (max-width: 740px) {
  .photo-hero { --print: max(168px, min(55vw, 29svh)); gap: 14px; padding-top: 78px; padding-bottom: 12px }
  .controls { margin-top: 12px }
  .actions { margin-top: 10px }
  .album-head { margin: 0 }
}
@media (max-height: 500px) and (min-width: 741px) {
  .photo-hero { padding-top: 75px; padding-bottom: 14px }
  .story { margin-bottom: 0 }
  .city::before { margin-bottom: 6px }
  .actions { margin-top: 12px }
}

/* Let the photograph show through the top corners of the incoming page.
   Keep the scroll timeline separate from the carousel's expand transition. */
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (animation-range: exit 0% exit 100%) {
    .photo-hero {
      view-timeline-name: --photo;
      overflow: clip visible;
      clip-path: inset(0 0 -5svh);
      box-shadow: 0 5svh #1a2624;
    }
    .shade { bottom: -5svh }
    .scene {
      animation: photo-drift linear both;
      animation-timeline: --photo;
      animation-range: exit 0% exit 100%;
    }
    .story,.album {
      animation: photo-lift ease-out both;
      animation-timeline: --photo;
      animation-range: exit 0% exit 75%;
    }
    @keyframes photo-lift { to { translate: 0 -3.5svh } }
    @keyframes photo-drift { to { translate: 0 22%; opacity: .65 } }
  }
}
</style>
