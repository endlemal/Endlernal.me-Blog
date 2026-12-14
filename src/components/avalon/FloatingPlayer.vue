<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { queue } from '../../data/music'
import { asked, current, listen, opener, playable, refused, sounding } from './player'
import YouTubeVideo from './YouTubeVideo.vue'

const root = useTemplateRef('root')
const audio = useTemplateRef('audio')
const screen = useTemplateRef('screen')
const panel = useTemplateRef('panel')
const expander = useTemplateRef('expander')
const open = ref(false)
// The opening link whose focus has been looked after.
let greeted: HTMLElement | null = null
const elapsed = ref(0)
const duration = ref(0)

const source = computed(() => {
  const song = current.value
  return song && playable(song) && song.audio
    ? song.audio
    : undefined
})
const video = computed(() => {
  const clip = current.value?.video
  if (source.value || !clip)
    return undefined
  return { ...clip, href: `https://www.youtube.com/watch?v=${clip.id}` }
})
// Distinguish a restricted song from a stream that failed just now.
const reason = computed(() => current.value?.audio
  ? '暂时无法在站内播放。'
  : '受版权限制，不能在站内播放。')
const position = computed(() => queue.findIndex(song => song.id === current.value?.id))
// Read out when the song changes or turns out not to play here.
const status = computed(() => {
  const song = current.value
  if (!song)
    return ''
  if (video.value)
    return `《${song.title}》，${song.artist}，YouTube ${video.value.version}。${open.value ? '请在视频内播放' : '展开播放器观看'}`
  return source.value
    ? `《${song.title}》，${song.artist}`
    : `《${song.title}》${reason.value}可以去网易云音乐播放`
})

function time(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function sync() {
  const player = audio.value
  if (!player || !source.value)
    return
  elapsed.value = player.currentTime
  duration.value = Number.isFinite(player.duration)
    ? player.duration
    : 0
  sounding.value = !player.paused && !player.ended
}

function refuse(id: number) {
  if (!refused.value.includes(id))
    refused.value.push(id)
  if (current.value?.id === id) {
    sounding.value = false
    release()
  }
}

// The element reports a failed stream here. By then another song may be the current one,
// so the song is found by the address the element was loading.
function failed() {
  const player = audio.value
  if (!player?.error || player.error.code === MediaError.MEDIA_ERR_ABORTED)
    return
  const song = queue.find(entry => entry.audio && new URL(entry.audio, location.href).href === player.currentSrc)
  if (song)
    refuse(song.id)
}

function pauseOthers() {
  for (const other of document.querySelectorAll('audio')) {
    if (other !== audio.value)
      other.pause()
  }
}

function videoPlaying(active: boolean) {
  if (!video.value)
    return
  if (active)
    pauseOthers()
  sounding.value = active
}

async function play() {
  const player = audio.value
  const song = current.value
  if (!player || !song || !source.value)
    return
  pauseOthers()
  try {
    await player.play()
  }
  catch (cause) {
    // Switching songs aborts the request before, and a browser may ask for a tap first.
    if (!(cause instanceof DOMException && ['AbortError', 'NotAllowedError'].includes(cause.name)))
      refuse(song.id)
  }
}

function toggle() {
  if (audio.value?.paused)
    play()
  else
    audio.value?.pause()
}

function step(by: number) {
  listen(queue[(position.value + by + queue.length) % queue.length])
}

function seek(event: Event) {
  if (audio.value)
    audio.value.currentTime = (event.target as HTMLInputElement).valueAsNumber
  sync()
}

// Only audio tracks participate in continuous playback. Video is always a manual choice.
function advance() {
  if (!source.value)
    return
  const next = queue.slice(position.value + 1).find(playable)
  if (next)
    listen(next)
  else
    sync()
}

async function collapse() {
  const inside = panel.value?.contains(document.activeElement)
  open.value = false
  await nextTick()
  if (inside)
    expander.value?.focus()
}

async function close() {
  const inside = root.value?.contains(document.activeElement)
  const origin = opener.value
  audio.value?.pause()
  release()
  opener.value = null
  greeted = null
  current.value = null
  sounding.value = false
  open.value = false
  // The link may be one that hides while the player is open, so wait until it is back.
  await nextTick()
  if (inside && origin?.isConnected)
    origin.focus({ preventScroll: true })
}

function yieldTo(event: Event) {
  if (event.target instanceof HTMLMediaElement && event.target !== audio.value) {
    audio.value?.pause()
    screen.value?.pause()
    release()
  }
}

// The system's media keys follow this player only while it is the one playing.
function claim() {
  if (!source.value)
    return
  sync()
  const song = current.value
  if (!song || !('mediaSession' in navigator))
    return
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: song.artist,
    artwork: [
      { src: song.cover },
    ],
  })
  navigator.mediaSession.setActionHandler('previoustrack', () => step(-1))
  navigator.mediaSession.setActionHandler('nexttrack', () => step(1))
}

function release() {
  if (!('mediaSession' in navigator))
    return
  navigator.mediaSession.metadata = null
  navigator.mediaSession.setActionHandler('previoustrack', null)
  navigator.mediaSession.setActionHandler('nexttrack', null)
}

watch(asked, async () => {
  elapsed.value = 0
  duration.value = 0
  const fromKeyboard = video.value && document.activeElement?.matches(':focus-visible') && !root.value?.contains(document.activeElement)
  if (video.value)
    open.value = true
  await nextTick()
  if (video.value && panel.value) {
    panel.value.scrollTop = 0
    if (fromKeyboard)
      panel.value.querySelector<HTMLAnchorElement>('.video-links a')?.focus({ preventScroll: true })
  }
  if (audio.value && source.value) {
    audio.value.currentTime = 0
    play()
  }
  else {
    // Without a source the element would keep playing the song before.
    audio.value?.pause()
    audio.value?.load()
    sounding.value = false
    release()
  }
  // A link that has just opened the player may hide itself, which drops the keyboard's focus.
  // Later songs, such as the next one in the queue, leave the focus where the visitor put it.
  const origin = opener.value
  if (origin && origin !== greeted) {
    greeted = origin
    if (getComputedStyle(origin).visibility === 'hidden' && !root.value?.contains(document.activeElement))
      expander.value?.focus()
  }
})

// Keep the song that is on in view inside the queue. Only the queue scrolls: on a short screen
// the whole panel scrolls instead, and the controls should stay where they are.
watch([open, current], async () => {
  await nextTick()
  const list = panel.value?.querySelector('.queue')
  const item = list?.querySelector('[aria-current]')
  if (!list || !item)
    return
  const frame = list.getBoundingClientRect()
  const row = item.getBoundingClientRect()
  if (row.top < frame.top)
    list.scrollTop -= frame.top - row.top
  else if (row.bottom > frame.bottom)
    list.scrollTop += row.bottom - frame.bottom
})

onMounted(() => document.addEventListener('play', yieldTo, true))
onBeforeUnmount(() => {
  document.removeEventListener('play', yieldTo, true)
  audio.value?.pause()
  release()
  opener.value = null
  greeted = null
  current.value = null
  sounding.value = false
})
</script>

<template>
  <Transition name="rise">
    <aside v-if="current" ref="root" class="player" :class="{ sounding, cinema: video && open }" aria-label="音乐播放器" @keydown.esc="open && collapse()">
      <audio
        ref="audio"
        :src="source"
        preload="none"
        @play="claim"
        @pause="sync"
        @timeupdate="sync"
        @durationchange="sync"
        @ended="advance"
        @error="failed"
      />
      <p class="status" role="status">
        {{ status }}
      </p>
      <div class="bar">
        <!-- A larger target for the pointer. The labelled button after the song does the same. -->
        <button class="disc" type="button" tabindex="-1" aria-hidden="true" :title="open ? '收起' : '展开'" @click="open = !open">
          <img :src="current.cover" alt="" width="300" height="300">
        </button>
        <p class="now">
          <b>{{ current.title }}</b><small>{{ video ? '视频 · ' : '' }}{{ current.artist }}</small>
        </p>
        <button v-if="source" type="button" :aria-label="sounding ? '暂停' : '播放'" @click="toggle">
          <i :class="sounding ? 'i-lucide-pause' : 'i-lucide-play'" aria-hidden="true" />
        </button>
        <button v-else-if="video" type="button" aria-label="上一首" @click="step(-1)">
          <i class="i-lucide-skip-back" aria-hidden="true" />
        </button>
        <a v-else :href="current.href" target="_blank" rel="noopener" aria-label="去网易云音乐播放" title="去网易云音乐播放">
          <i class="i-lucide-external-link" aria-hidden="true" />
        </a>
        <button type="button" aria-label="下一首" @click="step(1)">
          <i class="i-lucide-skip-forward" aria-hidden="true" />
        </button>
        <button
          ref="expander"
          type="button"
          :aria-expanded="open"
          :aria-controls="open ? 'player-panel' : undefined"
          :aria-label="open ? '收起播放器' : video ? '展开播放器观看视频' : '展开播放器'"
          @click="open = !open"
        >
          <i :class="open ? 'i-lucide-chevron-down' : video ? 'i-lucide-video' : 'i-lucide-chevron-up'" aria-hidden="true" />
        </button>
        <button type="button" aria-label="关闭播放器" @click="close">
          <i class="i-lucide-x" aria-hidden="true" />
        </button>
      </div>
      <!-- After the bar, so that Tab moves from the button that opens it into the panel. It is shown above the bar. -->
      <div v-if="open" id="player-panel" ref="panel" class="panel">
        <template v-if="video">
          <div class="video-links">
            <a :href="video.href" target="_blank" rel="noopener">
              <i class="i-lucide-video" aria-hidden="true" />YouTube · {{ video.version }}<i class="i-lucide-external-link" aria-hidden="true" />
            </a>
            <a :href="current.href" target="_blank" rel="noopener">
              网易云音乐<i class="i-lucide-external-link" aria-hidden="true" />
            </a>
          </div>
          <YouTubeVideo :id="video.id" :key="asked" ref="screen" :href="video.href" :title="current.title" @playing="videoPlaying" />
        </template>
        <template v-else>
          <p class="eyebrow" lang="en">
            Now Spinning
          </p>
          <div class="stage">
            <img class="art" :src="current.cover" alt="" width="300" height="300">
            <div class="words">
              <h3>{{ current.title }}</h3>
              <p>{{ current.artist }}</p>
              <a :href="current.href" target="_blank" rel="noopener">在网易云音乐打开<i class="i-lucide-external-link" aria-hidden="true" /></a>
            </div>
          </div>
        </template>
        <template v-if="source">
          <input
            class="seek"
            type="range"
            min="0"
            :max="duration || 1"
            step="any"
            :value="elapsed"
            :style="{ '--played': `${duration ? 100 * elapsed / duration : 0}%` }"
            aria-label="播放进度"
            :aria-valuetext="`${time(elapsed)} / ${time(duration)}`"
            @input="seek"
          >
          <p class="times">
            <span>{{ time(elapsed) }}</span><span>{{ duration ? time(duration) : '–:––' }}</span>
          </p>
        </template>
        <p v-else-if="!video" class="notice">
          这首歌{{ reason }}
        </p>
        <div v-if="!video" class="controls">
          <button type="button" aria-label="上一首" @click="step(-1)">
            <i class="i-lucide-skip-back" aria-hidden="true" />
          </button>
          <button v-if="source" class="main" type="button" :aria-label="sounding ? '暂停' : '播放'" @click="toggle">
            <i :class="sounding ? 'i-lucide-pause' : 'i-lucide-play'" aria-hidden="true" />
          </button>
          <a v-else class="main" :href="current.href" target="_blank" rel="noopener" aria-label="去网易云音乐播放" title="去网易云音乐播放">
            <i class="i-lucide-external-link" aria-hidden="true" />
          </a>
          <button type="button" aria-label="下一首" @click="step(1)">
            <i class="i-lucide-skip-forward" aria-hidden="true" />
          </button>
        </div>
        <ol class="queue" aria-label="播放队列">
          <li v-for="song in queue" :key="song.id">
            <button type="button" :aria-current="song.id === current.id || undefined" @click="listen(song)">
              <img :src="song.cover" alt="" width="300" height="300" loading="lazy">
              <span><b>{{ song.title }}</b><small>{{ song.artist }}</small></span>
              <em v-if="!playable(song)" :class="{ video: song.video }">{{ song.video ? '视频' : '网易云' }}</em>
            </button>
          </li>
        </ol>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.player {
  --bar: #fffdf9;
  --tile: #f6f2ed;
  --gray: #6f747e;
  --rule: #d3cac0;
  --brick: #b83b32;
  position: fixed;
  right: 2.4rem;
  bottom: calc(2.4rem + env(safe-area-inset-bottom));
  z-index: 3;
  display: flex;
  flex-direction: column-reverse;
  gap: 1rem;
  width: 34rem;
  max-width: calc(100vw - 2.4rem);
  max-height: calc(100dvh - 3.6rem - env(safe-area-inset-bottom));
  color: var(--ink);
  font: 1.3rem/1.4 Inter, system-ui, sans-serif;
}
html.dark .player { --bar: #2a3845; --tile: #26333f; --gray: #a1b3c1; --rule: #384855; --brick: #e0958d }
:where(.player) :where(h3,p,ol) { margin: 0; padding: 0; list-style: none }
:where(.player) :where(button,a) { color: inherit; font: inherit; text-decoration: none }
button { padding: 0; border: 0; background: none; cursor: pointer }
b { font-weight: 500 }
small { font-size: inherit }
:is(button,a,input):focus-visible { outline: 2px solid var(--blue); outline-offset: 2px }

.bar,.panel {
  background: var(--bar);
  box-shadow: inset 0 0 0 .075rem #24211c1a, 0 .5rem 1.6rem #241d1729;
}

.status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap }

.bar { flex: none; display: flex; align-items: center; height: 4.6rem; padding-right: .9rem; border-radius: 2.3rem }
.bar > :is(button,a):not(.disc) { flex: none; display: grid; place-items: center; width: 3.2rem; height: 3.2rem; border-radius: 50%; font-size: 1.7rem }
.disc {
  flex: none;
  display: grid;
  place-items: center;
  width: 4.6rem;
  height: 4.6rem;
  margin-right: 1.1rem;
  border-radius: 50%;
  background: center / 100% no-repeat url('../../assets/music/mini-disc.svg');
}
.disc img { width: 2.5rem; height: 2.5rem; border-radius: 50%; object-fit: cover; animation: spin 9s linear infinite paused }
.sounding .disc img { animation-play-state: running }
.now { flex: 1; display: grid; min-width: 0; margin-right: .4rem; line-height: 1.7rem }
.now :is(b,small) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.now small { color: var(--gray); font-size: 1.15rem }

.panel { display: grid; gap: 1.4rem; min-height: 0; overflow-y: auto; padding: 1.8rem 1.8rem 1rem; border-radius: 1.6rem; overscroll-behavior: contain }
.cinema .panel { grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content }
.video-links { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .8rem; font-size: max(12px,1.25rem) }
.video-links a { display: inline-flex; align-items: center; gap: .5rem; color: var(--blue) }
.video-links a:first-child { font-weight: 600 }
.video-links a:first-child i:first-child { color: var(--brick); font-size: 1.3em }
.video-links a:hover { text-decoration: underline; text-underline-offset: .25em }
@media (width > 680px) {
  .player.cinema { width: clamp(510px,52rem,560px) }
}
.eyebrow { color: var(--blue); font: 600 1.2rem/1.7rem Cormorant, serif; letter-spacing: .3rem; text-transform: uppercase }
.stage { display: flex; gap: 1.4rem; align-items: center }
.art { flex: none; width: 9.6rem; height: 9.6rem; border-radius: .6rem; object-fit: cover; box-shadow: 0 .4rem 1rem #241d1733 }
.words { display: grid; gap: .3rem; min-width: 0 }
.words h3 { font: 500 1.6rem/2.2rem Inter, system-ui, sans-serif }
.words p { color: var(--gray) }
.words a { display: inline-flex; gap: .4rem; align-items: center; margin-top: .5rem; color: var(--blue); font-size: 1.2rem }

.seek {
  width: 100%;
  height: 1.4rem;
  margin: 0;
  background: linear-gradient(var(--brick) 0 0) left / var(--played) .3rem no-repeat, linear-gradient(var(--rule) 0 0) center / 100% .3rem no-repeat;
  cursor: pointer;
  appearance: none;
}
.seek::-webkit-slider-thumb { width: 1.2rem; height: 1.2rem; border-radius: 50%; background: var(--brick); appearance: none }
.seek::-moz-range-thumb { width: 1.2rem; height: 1.2rem; border: 0; border-radius: 50%; background: var(--brick) }
.times { display: flex; justify-content: space-between; margin-top: -1.2rem; color: var(--gray); font-size: 1.1rem; font-variant-numeric: tabular-nums }
.notice { padding: .9rem 1.2rem; border-radius: .8rem; background: var(--tile); color: var(--gray); font-size: 1.2rem }

.controls { display: flex; gap: 2.2rem; align-items: center; justify-content: center; font-size: 2rem }
.controls > * { display: grid; place-items: center; width: 3.6rem; height: 3.6rem; border-radius: 50% }
.controls .main { width: 4.6rem; height: 4.6rem; background: var(--brick); color: #fffdf9 }
html.dark .controls .main { color: #17212b }

.queue { overflow-y: auto; max-height: 18.6rem; margin-inline: -.8rem; padding-top: .8rem; border-top: 1px solid var(--rule); overscroll-behavior: contain }
@media (min-height: 561px) {
  .cinema .queue { max-height: 16.8rem; padding-top: 0; border-top: none }
}
.queue button { display: flex; gap: 1rem; align-items: center; width: 100%; padding: .5rem .8rem; border-radius: .8rem; text-align: left }
.queue [aria-current] { background: var(--tile) }
.queue [aria-current] b { color: var(--brick) }
.queue img { flex: none; width: 3.2rem; height: 3.2rem; border-radius: .4rem; object-fit: cover }
.queue span { flex: 1; display: grid; min-width: 0; line-height: 1.6rem }
.queue :is(b,small) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.queue small { color: var(--gray); font-size: 1.1rem }
.queue em { flex: none; padding: .1rem .6rem; border: 1px solid var(--rule); border-radius: 1rem; color: var(--gray); font-size: 1rem; font-style: normal }
.queue em.video { color: var(--brick); font-size: max(11px,1rem) }

@keyframes spin { to { rotate: 1turn } }

@media (hover: hover) {
  .bar > :is(button,a):not(.disc):hover,.controls > :not(.main):hover,.queue button:hover { background: var(--tile) }
  .words a:hover { text-decoration: underline; text-underline-offset: .3em }
}

@media (prefers-reduced-motion: no-preference) {
  .rise-enter-active,.rise-leave-active { transition: opacity .25s var(--ease), translate .25s var(--ease) }
  .rise-enter-from,.rise-leave-to { opacity: 0; translate: 0 1.2rem }
}
@media (prefers-reduced-motion: reduce) {
  .disc img { animation: none }
}

@media (max-width: 680px) {
  .player { right: 1.2rem; left: 1.2rem; bottom: calc(1.2rem + env(safe-area-inset-bottom)); width: auto; max-width: none; max-height: calc(100dvh - 2.4rem - env(safe-area-inset-bottom)) }
  .queue { max-height: 30dvh }
}
/* A phone on its side: the whole panel scrolls, not the queue inside it. */
@media (max-height: 560px) {
  .queue { overflow: visible; max-height: none }
}
</style>
