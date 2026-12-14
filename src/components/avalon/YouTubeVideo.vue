<script setup lang="ts">
import type { VideoPlayer } from './youtube'
import { useMediaQuery } from '@vueuse/core'
import { ref, useTemplateRef, watch } from 'vue'
import { loadYouTube } from './youtube'

const props = defineProps<{ id: string, title: string, href: string }>()
const emit = defineEmits<{ playing: [active: boolean] }>()
const embed = useTemplateRef('embed')
const fits = useMediaQuery('(min-width: 266px) and (min-height: 320px)')
const issue = ref('')
const loading = ref(true)
let player: VideoPlayer | undefined

defineExpose({
  pause() {
    player?.pauseVideo?.()
  },
})

// The parent keys this component by song request. Discard delayed callbacks on a
// switch, collapse or retry, including callbacks from a still-loading API script.
watch(embed, async (host, _, onCleanup) => {
  if (!host)
    return
  let active = true
  loading.value = true
  const timer = setTimeout(fail, 15000)
  onCleanup(() => {
    active = false
    clearTimeout(timer)
    player?.destroy()
    player = undefined
    emit('playing', false)
  })

  function fail(code?: number) {
    if (!active)
      return
    loading.value = false
    issue.value = code === 101 || code === 150
      ? '暂时无法在站内播放，请前往 YouTube 确认'
      : '暂时无法加载 YouTube 视频'
  }

  try {
    const api = await loadYouTube()
    if (!active)
      return
    const frame = document.createElement('iframe')
    const url = new URL(`https://www.youtube-nocookie.com/embed/${props.id}`)
    url.search = new URLSearchParams({ enablejsapi: '1', playsinline: '1', origin: location.origin }).toString()
    frame.title = `《${props.title}》YouTube 视频`
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen = true
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.src = url.href
    host.append(frame)
    player = new api.Player(frame, {
      events: {
        onReady() {
          if (!active)
            return
          clearTimeout(timer)
          loading.value = false
        },
        onError: event => fail(event.data),
        onStateChange({ data }) {
          if (active)
            emit('playing', data === 1)
        },
      },
    })
  }
  catch {
    fail()
  }
})
</script>

<template>
  <div class="screen">
    <div v-if="!fits || issue" class="fallback">
      <p role="status">
        {{ fits ? issue : '屏幕空间不足，无法显示视频' }}
      </p>
      <div class="actions">
        <a :href="href" target="_blank" rel="noopener">
          在 YouTube 打开<i class="i-lucide-external-link" aria-hidden="true" />
        </a>
        <button v-if="fits" type="button" @click="issue = ''">
          <i class="i-lucide-refresh-cw" aria-hidden="true" />重试
        </button>
      </div>
    </div>
    <div v-else ref="embed" class="embed" :aria-busy="loading" />
  </div>
</template>

<style scoped>
.screen { width: 100%; aspect-ratio: 16 / 9; min-height: 200px; max-height: calc(100dvh - 16rem - env(safe-area-inset-bottom)); background: #171b22 }
.embed,.fallback { display: grid; width: 100%; height: 100%; place-items: center }
.embed :deep(iframe) { display: block; width: 100%; height: 100%; border: 0 }
.embed:empty::before { content: '正在加载 YouTube…'; color: #fff; font-size: max(13px,1.3rem) }
.fallback { align-content: center; gap: 14px; padding: 16px; text-align: center; background: var(--tile) }
.fallback p { margin: 0; font-size: max(14px,1.4rem) }
.actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center }
.actions :is(a,button) { display: inline-flex; align-items: center; gap: 6px; padding: 9px 12px; font-size: max(13px,1.3rem); text-decoration: none; background: var(--bar); color: var(--blue); border: 0; border-radius: 22px; cursor: pointer }
.actions a { color: var(--bar); background: var(--blue) }
.actions :focus-visible { outline: 2px solid var(--blue); outline-offset: 3px }
</style>
