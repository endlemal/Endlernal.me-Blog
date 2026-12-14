<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  item: { type: Object, required: true },
})
const mode = ref(0)
const split = ref(57)
const reverse = ref(false)
const big = ref(false)
const figure = ref()
const heat = ref('')
const failed = ref(false)
const ratio = ref('')
const left = computed(() => reverse.value ? props.item.b : props.item.a)
const right = computed(() => reverse.value ? props.item.a : props.item.b)
const threshold = ref(18)
const redraw = ref()
let current
watch(() => props.item, async (item) => {
  split.value = 57
  reverse.value = false
  threshold.value = 18
  current = item
  redraw.value = undefined
  ratio.value = ''
  heat.value = ''
  failed.value = false
  const images = [item.a, item.b].map((src) => {
    const img = new Image()
    img.src = src
    return img
  })
  try {
    await Promise.all(images.map(img => img.decode()))
  }
  catch {
    if (current === item)
      failed.value = true
    return
  }
  if (current !== item)
    return
  const canvas = document.createElement('canvas')
  canvas.width = images[0].naturalWidth
  canvas.height = images[0].naturalHeight
  if (images[1].naturalWidth !== canvas.width || images[1].naturalHeight !== canvas.height)
    return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const [a, b] = images.map((img) => {
    ctx.drawImage(img, 0, 0)
    return ctx.getImageData(0, 0, canvas.width, canvas.height)
  })
  const map = ctx.createImageData(canvas.width, canvas.height)
  function draw() {
    let count = 0
    for (let i = 0; i < a.data.length; i += 4) {
      const d = Math.max(
        Math.abs(a.data[i] - b.data[i]),
        Math.abs(a.data[i + 1] - b.data[i + 1]),
        Math.abs(a.data[i + 2] - b.data[i + 2]),
      )
      const changed = d > threshold.value
      if (changed)
        count++
      const gray = b.data[i + 1] * 0.5 + 112
      map.data[i] = changed ? 190 : gray
      map.data[i + 1] = changed
        ? 83
        : gray + 4
      map.data[i + 2] = changed
        ? 45
        : gray + 6
      map.data[i + 3] = 255
    }
    ctx.putImageData(map, 0, 0)
    ratio.value = (count * 100 / (canvas.width * canvas.height)).toFixed(2)
    heat.value = canvas.toDataURL()
  }
  draw()
  redraw.value = draw
}, { immediate: true })
function expand() {
  big.value = !big.value
  if (big.value)
    figure.value.focus()
}
</script>

<template>
  <section ref="figure" class="compare" :class="{ big }" tabindex="-1" @keydown.esc="big = false">
    <div class="controls flexline">
      <div class="modes">
        <button v-for="(name, i) in ['滑动', '并排', '差异']" :key="i" :aria-pressed="mode === i" @click="mode = i">
          <i :class="['i-lucide-columns-2', 'i-lucide-gallery-horizontal-end', 'i-lucide-scan-line'][i]" />{{ name }}
        </button>
      </div>
      <div class="toolrow">
        <button v-if="mode !== 2" class="iconbtn" title="交换前后" aria-label="交换前后" @click="reverse = !reverse">
          <i class="i-lucide-arrow-left-right" />
        </button>
        <button class="iconbtn" :title="big ? '退出大图' : '放大查看'" :aria-label="big ? '退出大图' : '放大查看'" @click="expand">
          <i :class="big ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'" />
        </button>
      </div>
    </div>
    <div class="stage" :class="{ pair: mode === 1 }">
      <template v-if="mode !== 2 && !failed">
        <span class="corner"><b>{{ reverse ? 'B' : 'A' }}</b>{{ reverse ? '调整后' : '调整前' }}</span>
        <span class="corner right"><b>{{ reverse ? 'A' : 'B' }}</b>{{ reverse ? '调整前' : '调整后' }}</span>
      </template>
      <span v-if="failed">图片无法读取，请刷新后重试。</span>
      <div v-else-if="mode === 0" class="wipe" :style="{ '--pos': `${split}%` }">
        <img :src="right" alt="右侧样式" draggable="false">
        <img class="over" :src="left" alt="左侧样式" draggable="false">
        <div class="cut">
          <span><i class="i-lucide-chevrons-left-right" /></span>
        </div>
        <input v-model.number="split" type="range" min="0" max="100" aria-label="前后分隔位置">
      </div>
      <template v-else-if="mode === 1">
        <img :src="left" alt="左侧样式"><img :src="right" alt="右侧样式">
      </template>
      <template v-else>
        <span class="corner rusty">橙色标出变化像素</span>
        <img v-if="heat" :src="heat" class="map" alt="局部像素差异图">
        <span v-else>等待同尺寸截图</span>
      </template>
    </div>
    <div class="comparefoot flexline">
      <template v-if="mode === 0">
        <button @click="split = 50">
          <i class="i-lucide-align-horizontal-justify-center" />居中
        </button>
        <small>拖动分隔线或用 ← → 微调</small>
      </template>
      <small v-else-if="mode === 1">同视口 · 同比例</small>
      <label v-else>阈值 {{ threshold }} <input v-model.number="threshold" type="range" min="0" max="100" aria-label="差异阈值" @change="redraw?.()"></label>
      <span :title="`相同位置的像素只要任一 RGB 通道差值大于 ${threshold} 就计入变化`">差异 <b>{{ ratio || '…' }}%</b></span>
    </div>
  </section>
</template>
