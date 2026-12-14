<script setup lang="ts">
import { computed, ref } from 'vue'

const { kind } = defineProps<{ kind: 'sample' | 'field' | 'fade' }>()
const titles = {
  sample: ['01', '亮区与色相', 'SAMPLING'],
  field: ['02', '三束光的叠加', 'LIGHT FIELD'],
  fade: ['03', '中途切换的权重', 'CROSS-FADE'],
}

// Westminster, 96 × 96. Freeze the example so the diagrams stay in sync with the text.
const weights = [
  1979576,
  1096377,
  36904,
  713,
  536,
  1692,
  50310,
  10776508,
  142482,
  16697,
  10014,
  27175,
]
const sources = [
  {
    name: '主光',
    x: 0.218,
    y: 0.139,
    rx: 0.22,
    ry: 0.25,
    height: 99,
    color: '#91d8ff',
  },
  {
    name: '反光',
    x: 0.539,
    y: 0.775,
    rx: 0.21,
    ry: 0.33,
    height: 81,
    color: '#ffac9c',
  },
  {
    name: '补光',
    x: 0.782,
    y: 0.54,
    rx: 0.19,
    ry: 0.34,
    height: 31,
    color: '#a8b7ff',
  },
]
const active = ref(-1)

// Project a normalized surface onto an oblique grid. Heights are illustrative.
function point(u: number, v: number) {
  let z = 0
  for (const [i, s] of sources.entries()) {
    if (active.value === -1 || active.value === i)
      z += s.height * Math.exp(-(((u - s.x) / s.rx) ** 2 + ((v - s.y) / s.ry) ** 2))
  }
  return [128 + 406 * u - 90 * v, 120 + 64 * u + 104 * v - z]
}

const mesh = computed(() => {
  const rows = 26
  const cols = 40
  const grid = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => point(i / cols, j / rows).map(n => n.toFixed(1)).join(',')))
  const lines = [
    ...grid,
    ...grid[0].map((_, i) => grid.map(row => row[i])),
  ]
  return lines.map(points => `M${points.join(' ')}`).join('')
})
</script>

<template>
  <figure class="plate" :class="kind">
    <div class="heading">
      <b>FIG. {{ titles[kind][0] }}</b>
      <strong>{{ titles[kind][1] }}</strong>
      <span>{{ titles[kind][2] }}</span>
    </div>
    <div v-if="kind === 'sample'" class="charts">
      <svg viewBox="0 0 280 233" role="img" aria-label="将整图采样为九十六乘九十六像素，左上象限获得最高亮度权重">
        <defs>
          <pattern id="sample-grid" width="14" height="14" x="56" y="20" patternUnits="userSpaceOnUse">
            <path d="M14 0H0V14" fill="none" stroke="currentColor" opacity=".38" />
          </pattern>
        </defs>
        <g fill="none" stroke="currentColor">
          <rect x="56" y="20" width="168" height="168" fill="url(#sample-grid)" />
          <path d="M140 20V188 M56 104H224" stroke-dasharray="3 3" />
          <rect x="56" y="20" width="84" height="84" fill="var(--key)" fill-opacity=".13" stroke="var(--key)" stroke-width="1.5" />
          <path d="M48 20H36 M42 20V188 M36 188H48" />
        </g>
        <g fill="var(--key)">
          <circle cx="92.5" cy="66.7" r="11" fill="none" stroke="currentColor" />
          <circle cx="92.5" cy="66.7" r="4" />
          <path d="M76 66.7H109 M92.5 50V83" stroke="var(--key)" />
        </g>
        <text x="26" y="106" transform="rotate(-90 26 106)">96 px</text>
        <text x="140" y="219">四个象限 · 亮度³</text>
      </svg>
      <svg viewBox="0 0 280 233" role="img" aria-label="十二个色相区间按色度平方加权，蓝色约占百分之七十六，红色约占百分之十四">
        <g transform="translate(140 104)" fill="none" stroke="currentColor">
          <circle v-for="r in [40, 62, 84]" :key="r" :r="r" opacity=".45" stroke-dasharray="2 3" />
          <g v-for="(weight, i) in weights" :key="i" :transform="`rotate(${i * 30})`">
            <path d="M0 -40V-88" opacity=".28" />
            <path :d="`M0 -40v-${4 + 40 * weight / weights[7]}`" :stroke="`hsl(${i * 30} 55% 57%)`" stroke-width="10" />
          </g>
        </g>
        <text x="140" y="110">12</text>
        <text x="140" y="219">色相分布 · 色度²</text>
      </svg>
    </div>
    <template v-else-if="kind === 'field'">
      <svg viewBox="0 0 580 313" role="img" aria-label="三维线框图，主光在左上，反光在下方，右侧有较低的补光。可用下方按钮分开查看。">
        <defs>
          <linearGradient id="light-mesh" x1="15%" x2="70%" y1="5%" y2="100%">
            <stop stop-color="#92dfff" /><stop offset=".47" stop-color="#80b6ea" />
            <stop offset=".74" stop-color="#f7b6ab" /><stop offset="1" stop-color="#98aaff" />
          </linearGradient>
          <pattern id="blueprint" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r=".85" fill="#c3d7ec" opacity=".2" />
          </pattern>
        </defs>
        <rect width="580" height="313" fill="url(#blueprint)" />
        <path d="M128 120L534 184L444 288L38 224Z M83 172L489 236 M331 152L241 256" fill="none" stroke="#a1bdd9" stroke-dasharray="4 5" opacity=".48" />
        <path :d="mesh" fill="none" :stroke="active < 0 ? 'url(#light-mesh)' : sources[active].color" stroke-width=".85" opacity=".84" />
        <g v-for="(s, i) in sources" :key="s.name" :opacity="active < 0 || active === i ? 1 : 0">
          <path :d="`M${point(s.x, s.y)} L${['164 38H104', '322 74H353', '474 113H500'][i]}`" :stroke="s.color" fill="none" stroke-width="1.3" />
          <circle :cx="point(s.x, s.y)[0]" :cy="point(s.x, s.y)[1]" r="4" :fill="s.color" stroke="#0d2236" />
          <text :x="[70, 388, 533][i]" :y="[44, 80, 119][i]" :style="{ fill: s.color }">{{ s.name }}</text>
        </g>
      </svg>
      <div class="switch" role="group" aria-label="选择要观察的光源">
        <button v-for="(name, i) in ['合成', '主光', '反光', '补光']" :key="name" :aria-pressed="active === i - 1" @click="active = i - 1">
          {{ name }}
        </button>
      </div>
    </template>
    <svg v-else viewBox="0 0 580 240" role="img" aria-label="在第二百二十五毫秒换成第三张照片，A 和 B 的权重从当前值连续下降，C 的权重从零增加到一">
      <defs>
        <clipPath id="until-turn"><rect width="214" height="200" /></clipPath>
      </defs>
      <g stroke="currentColor" opacity=".4" fill="none">
        <path d="M54 48H534 M54 112H534 M54 176H534" stroke-dasharray="3 5" />
        <path d="M54 48V176H534" />
      </g>
      <g fill="none" stroke-width="3">
        <g clip-path="url(#until-turn)">
          <path d="M54 48 C134 60.8 134 176 374 176" stroke="var(--key)" />
          <path d="M54 176 C134 163.2 134 48 374 48" stroke="var(--accent)" />
        </g>
        <path d="M214 150.7 C294 153.2 294 176 534 176" stroke="var(--key)" stroke-dasharray="6 3" />
        <path d="M214 73.3 C294 83.6 294 176 534 176" stroke="var(--accent)" />
        <path d="M214 176 C294 163.2 294 48 534 48" stroke="var(--third)" />
      </g>
      <path d="M214 38V186" stroke="currentColor" stroke-dasharray="4 3" />
      <circle cx="214" cy="73.3" r="5" fill="var(--accent)" /><circle cx="214" cy="150.7" r="5" fill="var(--key)" />
      <text x="214" y="27">切到 C</text>
      <text x="29" y="54" style="fill: var(--key)">A</text>
      <text x="29" y="181" style="fill: var(--accent)">B</text>
      <text x="554" y="54" style="fill: var(--third)">C</text>
      <text x="54" y="214">0</text><text x="214" y="214">225 ms</text><text x="505" y="214">675 ms</text>
    </svg>
    <figcaption><slot /></figcaption>
  </figure>
</template>

<style scoped>
.plate {
  --key: #176aa7;
  --accent: #ac4831;
  --third: #21816a;
  container-type: inline-size;
  margin: 2em 0;
  border-block: 1px solid var(--line);
  color: var(--muted);
}
:is(.dark) .plate { --key: #92dfff; --accent: #ffac9c; --third: #89dfba }
.heading { display: flex; align-items: center; gap: 14px; padding: 16px 0 }
.heading b, .heading span { font: 12px/1.4 ui-monospace, monospace; letter-spacing: .08em }
.heading b { color: var(--key) }
.heading span { margin-left: auto }
.heading strong { color: var(--ink); font-size: 16px; font-weight: 550 }
.charts { display: grid; grid-template-columns: 1fr 1fr }
.charts svg + svg { border-left: 1px dashed var(--line) }
svg { display: block; width: 100% }
text { fill: var(--caption); text-anchor: middle; font: 15px Inter, system-ui, sans-serif }
.field svg { background: #0f2337; border-radius: 6px }
.field text { font-size: 17px }
.switch { display: flex; justify-content: center; gap: 4%; margin-top: 8px }
.switch button { padding-inline: 6px; font-size: 14px; line-height: 40px; border-bottom: 1px solid transparent }
.switch button:hover, .switch button[aria-pressed=true] { color: var(--ink); border-color: currentColor }
figcaption { font-size: 14px; line-height: 1.7; padding: 15px 0 18px }
@container (max-width: 500px) {
  .heading { gap: 10px }
  .heading span { display: none }
  text, .field text { font-size: 22px }
  .charts text { font-size: 19px }
  .switch { gap: 1% }
}
</style>
