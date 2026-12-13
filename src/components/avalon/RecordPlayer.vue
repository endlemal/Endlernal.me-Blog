<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { playlist } from '../../data/avalon'
import AvalonDialog from './AvalonDialog.vue'

const grooves = import.meta.glob<string>('../../../design/first-screen/assets/img{9,1?,2[0-3]}.svg', {
  eager: true,
  import: 'default',
})
const rings = Array.from({ length: 15 }, (_, i) => grooves[`../../../design/first-screen/assets/img${i + 9}.svg`])
const audio = useTemplateRef('audio')
const dialog = useTemplateRef('dialog')
const showPlaylist = ref(false)
const index = ref(0)
const track = computed(() => playlist[index.value])
const playing = ref(false)
const error = ref(false)
const elapsed = ref(0)
const duration = ref(0)
const progress = computed(() => duration.value
  ? 100 * elapsed.value / duration.value
  : 0)

function time(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function sync() {
  const player = audio.value
  if (!player)
    return
  elapsed.value = player.currentTime
  duration.value = Number.isFinite(player.duration)
    ? player.duration
    : 0
  playing.value = !player.paused && !player.ended
}

function seek(event: Event) {
  if (audio.value)
    audio.value.currentTime = (event.target as HTMLInputElement).valueAsNumber
  sync()
}

async function play() {
  const player = audio.value
  if (!player || !track.value.audio)
    return
  if (error.value) {
    error.value = false
    player.load()
  }
  try {
    await player.play()
  }
  catch (cause) {
    if (!(cause instanceof DOMException && cause.name === 'AbortError'))
      error.value = true
  }
}

function select(i: number, autoplay: boolean) {
  const player = audio.value
  if (!player)
    return
  if (i !== index.value) {
    player.pause()
    index.value = i
    error.value = false
    if (track.value.audio)
      player.src = track.value.audio
    else
      player.removeAttribute('src')
    player.load()
    sync()
  }
  if (autoplay)
    play()
  dialog.value?.close()
}

function step(delta: number) {
  select((index.value + delta + playlist.length) % playlist.length, playing.value)
}

function toggle() {
  if (!track.value.audio)
    showPlaylist.value = true
  else if (playing.value)
    audio.value?.pause()
  else
    play()
}

onBeforeUnmount(() => audio.value?.pause())
</script>

<template>
  <section id="media" class="music" aria-label="音乐播放器">
    <h2>
      <RouterLink to="/avalon/notes#media"><img src="../../../design/first-screen/assets/imgHeadphones.svg" alt="">Listening To</RouterLink>
    </h2>
    <audio
      ref="audio" preload="metadata"
      @loadedmetadata="sync" @timeupdate="sync" @playing="sync" @pause="sync" @ended="sync"
      @error="error = true"
    />
    <div class="player" :class="{ playing }">
      <button class="record" aria-label="打开歌单" title="打开歌单" aria-haspopup="dialog" @click="showPlaylist = true">
        <span class="vinyl">
          <img v-for="(src, i) in rings" :key="i" :src="src" alt="">
        </span>
        <img class="cover" :src="track.cover" alt="">
      </button>
      <div class="track">
        <button class="title" aria-live="polite" aria-haspopup="dialog" @click="showPlaylist = true">
          {{ track.title }}<small>{{ track.artist }}</small>
        </button>
        <div class="controls">
          <button aria-label="上一首" @click="step(-1)">
            <img src="../../../design/first-screen/assets/imgSkipBack.svg" alt="">
          </button>
          <button
            class="play" :aria-label="track.audio ? (playing ? '暂停' : '播放') : 'M01 推荐与原创试听'"
            :title="track.audio ? (playing ? '暂停' : '播放') : '查看推荐和原创试听'"
            :aria-haspopup="track.audio ? undefined : 'dialog'" @click="toggle"
          >
            <span v-if="playing" class="pause" />
            <img v-else src="../../../design/first-screen/assets/imgPlay.svg" alt="">
          </button>
          <button aria-label="下一首" @click="step(1)">
            <img src="../../../design/first-screen/assets/imgSkipForward.svg" alt="">
          </button>
        </div>
        <button v-if="!track.audio" class="preview" aria-label="查看试听曲目" aria-haspopup="dialog" @click="showPlaylist = true">
          <img src="../../../design/first-screen/assets/img24.svg" alt="">
        </button>
        <button v-else-if="error" class="retry" @click="play">
          加载失败，重试
        </button>
        <label v-else class="timeline">
          <input
            type="range" min="0" :max="duration" step="0.1" :value="elapsed" :disabled="!duration"
            aria-label="播放进度" :aria-valuetext="`${time(elapsed)} / ${time(duration)}`"
            :style="{ '--progress': `${progress}%` }" @input="seek"
          >
          <span>{{ time(elapsed) }} / {{ time(duration) }}</span>
        </label>
      </div>
    </div>
    <AvalonDialog v-if="showPlaylist" ref="dialog" label="岛上歌单" @close="showPlaylist = false">
      <div class="playlist">
        <h3>Listening To</h3>
        <template v-for="(item, i) in playlist" :key="item.title">
          <a v-if="item.link" :href="item.link" target="_blank" rel="noopener">
            <img :src="item.cover" alt="">
            <span>{{ item.title }} · {{ item.artist }}<small>推荐 · 在 Apple Music 搜索</small></span>
            <i class="i-lucide-arrow-up-right" />
          </a>
          <button v-else @click="select(i, true)">
            <img :src="item.cover" alt="">
            <span>{{ item.title }}<small>{{ item.artist }} · 站内试听</small></span>
            <i :class="index === i && playing ? 'i-lucide-audio-lines' : 'i-lucide-play'" />
          </button>
        </template>
      </div>
    </AvalonDialog>
  </section>
</template>

<style scoped>
.music { grid-row: 1; grid-column: 2 / -1; display: flex; flex-direction: column; justify-content: space-between; width: 31.5rem }
.player { display: flex; align-items: center; height: 12.5rem; gap: 1.9rem }
.record { position: relative; width: 16.94rem; flex: none }
.vinyl { position: absolute; top: .077rem; left: 5.39rem; width: 11.781rem; height: 11.781rem }
.vinyl img { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%) }
.vinyl img:first-child { top: 52.65%; width: 12.705rem }
.vinyl img:nth-child(2) { width: 11.011rem }
.vinyl img:nth-child(3) { width: 10.4104rem }
.vinyl img:nth-child(4) { width: 9.8098rem }
.vinyl img:nth-child(5) { width: 9.2092rem }
.vinyl img:nth-child(6) { width: 8.6086rem }
.vinyl img:nth-child(7) { width: 8.008rem }
.vinyl img:nth-child(8) { width: 7.4074rem }
.vinyl img:nth-child(9) { width: 6.8068rem }
.vinyl img:nth-child(10) { width: 6.2062rem }
.vinyl img:nth-child(11) { width: 5.6056rem }
.vinyl img:nth-child(12) { width: 5.005rem }
.vinyl img:nth-child(13) { width: 4.4044rem }
.vinyl img:nth-child(14) { width: 3.927rem }
.vinyl img:nth-child(15) { width: .693rem }
.cover { position: relative; width: 11.935rem; aspect-ratio: 1; object-fit: cover; border-radius: .3rem; box-shadow: 0 .4rem .9rem #241d173d }
.track { display: flex; flex-direction: column; justify-content: space-between; height: 12.2rem; width: 12.4rem; color: var(--ink) }
.title { text-align: left; font-size: 2.9rem; font-weight: 500; letter-spacing: -.065rem; line-height: 3.7rem }
.title small { display: block; color: var(--muted); font-size: max(13px,1.5rem); font-weight: 400; line-height: 1.9rem; letter-spacing: 0 }
.controls { display: flex; justify-content: space-between; align-items: center; margin-inline: -.75rem }
.controls button { display: grid; place-items: center; width: 3.6rem; height: 4rem; border-radius: 50% }
.controls img { width: 2.1rem }
.controls .play { width: 4rem; background: var(--round-button); box-shadow: 0 .2rem .5rem #241d172e }
.play img { width: 1.4rem }
.pause { width: 1.15rem; height: 1.35rem; border-inline: .4rem solid white }
.preview, .timeline, .retry { position: relative; height: 1.4rem; width: 100% }
.preview img { width: 100% }
.retry { font-size: 12px; line-height: 1; color: var(--caption) }
.timeline input {
  appearance: none;
  cursor: pointer;
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  height: 24px;
  width: 100%;
  margin: 0;
  background: linear-gradient(to right, var(--blue) var(--progress),var(--line) var(--progress)) center / 100% .4rem no-repeat;
  accent-color: var(--blue);
}
.timeline input::-webkit-slider-thumb {
  appearance: none;
  width: 1.1rem;
  height: 1.1rem;
  border: .16rem solid var(--paper);
  border-radius: 50%;
  background: var(--blue);
  box-shadow: 0 1px 3px #0003;
}
.timeline span {
  display: none;
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  padding: 2px 6px;
  background: var(--paper);
  border-radius: 6px;
  font: 12px Inter,sans-serif;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.timeline:is(:hover,:focus-within) span { display: block }
.playlist { width: min(75vw, 310px) }
.playlist h3 { margin-bottom: 18px; font: 600 32px/1.2 Cormorant,serif; color: var(--ink) }
.playlist :is(a,button) { display: flex; gap: 14px; align-items: center; text-align: left; width: 100%; padding-block: 14px; border-top: 1px solid var(--line); font-weight: 500 }
.playlist img { width: 48px; height: 48px; border-radius: 4px; object-fit: cover }
.playlist small { display: block; font-size: 13px; color: var(--muted); font-weight: 400 }
.playlist i { margin-left: auto; font-size: 18px; flex: none }
.playlist :is(a,button):hover { color: var(--ink) }
@media (prefers-reduced-motion: no-preference) {
  .vinyl { transition: translate .5s var(--ease) }
  .vinyl::after {
    content: '';
    position: absolute;
    inset: 0;
    background: conic-gradient(transparent, #fff2, transparent 15%, transparent 50%, #fff2, transparent 65%);
    border-radius: 50%;
    animation: spin 4s linear infinite paused;
    opacity: 0;
    transition: opacity .45s;
  }
  .playing .vinyl, .record:is(:hover,:focus-visible) .vinyl { translate: .9rem 0 }
  .playing .vinyl::after { animation-play-state: running; opacity: 1 }
  @keyframes spin { to { transform: rotate(1turn) } }
  .controls button { transition: transform .25s var(--ease) }
  .controls button:hover { transform: scale(1.1) }
  .controls button:active { transform: scale(.93) }
}
@media (max-width: 680px) {
  .music { width: min(100%, 340px); align-items: center; gap: 14px }
  .player { width: 100%; height: auto; justify-content: space-between; gap: 1rem }
  .track { width: 44%; height: 126px }
  .title { font-size: 26px; line-height: 32px }
  .title small { font-size: 14px; line-height: 20px }
  .controls { margin-inline: 0 }
  .controls button { width: 38px; height: 40px }
  .controls .play { width: 40px }
  .timeline input { height: 32px }
}
</style>
