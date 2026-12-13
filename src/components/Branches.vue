<script setup lang="ts">
// Adapted from antfu.me ArtPlum.vue, see LICENSE-antfu.
import { useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const canvas = ref<HTMLCanvasElement>()
const motion = usePreferredReducedMotion()
let frame = 0

function draw() {
  cancelAnimationFrame(frame)
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx)
    return
  const w = innerWidth
  const h = innerHeight
  const dpi = Math.min(devicePixelRatio, 2)
  el.width = w * dpi
  el.height = h * dpi
  ctx.scale(dpi, dpi)
  ctx.strokeStyle = getComputedStyle(el).color
  type Branch = [x: number, y: number, angle: number, steps: number]
  let tips: Branch[] = [
    [w * 0.22, 0, 1.7, 98],
    [w * 0.8, h, -1.35, 96],
  ]
  if (w > 700)
    tips.push([0, h * 0.65, -0.17, 125], [w, h * 0.33, 3.3, 122])

  function tick() {
    const current = tips
    tips = []
    ctx!.beginPath()
    for (const [x, y, a, left] of current) {
      const length = 1 + Math.random() * 4
      const nx = x + length * Math.cos(a)
      const ny = y + length * Math.sin(a)
      ctx!.moveTo(x, y)
      ctx!.lineTo(nx, ny)
      if (left <= 1 || nx < 0 || ny < 0 || nx > w || ny > h)
        continue
      tips.push([
        nx,
        ny,
        a + (Math.random() - 0.5) * 0.52,
        left - 1,
      ])
      if (Math.random() < 0.075 && left > 10) {
        tips.push([
          nx,
          ny,
          a + (Math.random() > 0.5
            ? 0.65
            : -0.65),
          Math.floor(left * 0.58),
        ])
      }
    }
    ctx!.stroke()
  }
  const animate = () => {
    tick()
    if (tips.length)
      frame = requestAnimationFrame(animate)
  }
  if (motion.value === 'reduce') {
    while (tips.length) tick()
  }
  else {
    animate()
  }
}
onMounted(draw)
watch(motion, draw)
useEventListener('resize', draw)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <canvas ref="canvas" class="branches" aria-hidden="true" />
</template>
