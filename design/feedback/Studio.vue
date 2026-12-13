<script setup>
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import Compare from './Compare.vue'

const scenes = [
  {
    key: 'photo',
    name: '图像日记',
    file: 'VisualDiary.vue',
    selector: '.frame',
    scope: '仅此组件',
    note: '照片改成黑白，圆角再柔和一点。保留右下角的翻页指示。',
    changes: [
      [
        '.slide',
        'filter',
        'none',
        'grayscale(100%) contrast(1.12)',
      ],
      [
        '.frame',
        'border-radius',
        '1.3rem',
        '3.2rem',
      ],
      [
        '.photo-title',
        'color',
        '#fffcfa6b',
        '#fffcfa',
      ],
    ],
  },
  {
    key: 'nav',
    name: '双语导航',
    file: 'blog.css',
    selector: '.nav-section',
    scope: '仅桌面',
    note: '三个中文小标题一起缩小，保留右侧图标和手机的 11px。',
    changes: [
      [
        '.nav-section [lang="zh-CN"]',
        'font-size',
        '12px',
        '9.6px',
      ],
    ],
  },
  {
    key: 'intro',
    name: '首屏题字',
    file: 'avalon.css',
    selector: '.intro',
    scope: '仅此组件',
    note: '斜体标题和按钮用相同的灰绿色。只改花园首屏，其他页面配色保留。',
    changes: [
      [
        '.intro em',
        'color',
        '#22212b',
        '#557066',
      ],
      [
        '.intro .cta',
        'background-color',
        '#304f68',
        '#557066',
      ],
    ],
  },
].map(s => ({ ...s, a: new URL(`./${s.key}-a.png`, import.meta.url).href, b: new URL(`./${s.key}-b.png`, import.meta.url).href }))

const tabs = [
  ['capture', '深度采集', 'i-lucide-radio'],
  ['compare', '视觉对比', 'i-lucide-square-split-horizontal'],
  ['history', '反馈历史', 'i-lucide-history'],
]
const statuses = ['待处理', '已实现', '已验收', '已撤回']
const key = 'avalon-feedback-design-v2'
const view = ref('compare')
const scene = ref(0)
const active = computed(() => scenes[scene.value])
function draft(i) {
  const s = scenes[i]
  return {
    scene: i,
    scope: s.scope,
    note: s.note,
    include: true,
    selected: s.changes.map((_, n) => n),
  }
}
const drafts = reactive(scenes.map((_, i) => draft(i)))
const current = computed(() => drafts[scene.value])
const complete = computed(() => current.value.selected.length === active.value.changes.length)
watch(complete, (value) => {
  if (!value)
    current.value.include = false
})
function example(i, status, serial) {
  return {
    ...draft(i),
    id: `DEMO-00${serial}`,
    status,
    time: '示例记录',
    events: [
      '已保存',
      ...statuses.slice(1, status + 1),
    ],
  }
}
function baseline() {
  return [
    example(1, 0, 3),
    example(0, 1, 2),
    example(2, 2, 1),
  ]
}
function restore() {
  try {
    return JSON.parse(localStorage.getItem(key)) || baseline()
  }
  catch { return baseline() }
}
const records = ref(restore())
const selected = ref(records.value[0])
const filter = ref(-1)
const query = ref('')
const filtered = computed(() => records.value.filter(r => (filter.value === -1 || filter.value === r.status)
  && [
    r.id,
    scenes[r.scene].name,
    r.note,
    r.scope,
  ].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
watch(filtered, (list) => {
  if (!list.includes(selected.value))
    selected.value = list[0]
})
const dialog = ref()
const modal = ref('')
const toast = ref('')
let toastTimer
function notify(text) {
  clearTimeout(toastTimer)
  toast.value = text
  toastTimer = setTimeout(() => toast.value = '', 3100)
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(records.value))
  }
  catch { notify('浏览器存储不可用，本次操作只在当前标签页有效。') }
}
function open(name) {
  modal.value = name
  dialog.value.showModal()
}
function close() {
  dialog.value.close()
}
function go(to) {
  location.hash = to
}
function route() {
  const hash = location.hash.slice(1)
  view.value = tabs.find(t => t[0] === hash)?.[0] || 'compare'
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', route)
route()
function save() {
  const row = JSON.parse(JSON.stringify(current.value))
  row.time = new Date().toLocaleString('zh-CN', { hour12: false })
  row.id = `DEMO-${String(records.value.length + 1).padStart(3, '0')}`
  row.status = 0
  row.events = ['已保存']
  records.value.unshift(row)
  filter.value = -1
  query.value = ''
  selected.value = records.value[0]
  persist()
  go('history')
  notify(`${row.id} 已保存在本机演示历史`)
}
function transition(status) {
  close()
  const r = selected.value
  r.status = status
  r.events.push(status === 0
    ? '重新打开'
    : statuses[status])
  filter.value = -1
  persist()
  notify(`${r.id} · ${statuses[status]}`)
}
function reset() {
  close()
  records.value = baseline()
  drafts.splice(0, drafts.length, ...scenes.map((_, i) => draft(i)))
  scene.value = 0
  selected.value = records.value[0]
  filter.value = -1
  query.value = ''
  persist()
}
function revisit(r) {
  scene.value = r.scene
  drafts[r.scene] = {
    ...draft(r.scene),
    note: r.note,
    include: r.include,
    scope: r.scope,
    selected: [...r.selected],
  }
  go('compare')
  notify('已复制为新草稿，原记录会保留')
}

const steps = [
  [
    '12px',
    '初始取样',
    '读取目标元素的中文字号，保存起点。',
    '基线',
  ],
  [
    '10px',
    'CSS.setStyleTexts',
    '实际字号变为 10px，观察端未收到样式表事件。',
    '取样补齐',
  ],
  [
    '12px',
    'CSS.setStyleSheetText',
    '还原样式表。当前值回到起点，净变化暂时为零。',
    '取样补齐',
  ],
  [
    '9.6px',
    'CSSOM · fontSize',
    '观察端收到一次变更通知。再读取计算样式，确认最终字号。',
    '事件 + 取样',
  ],
]
const cursor = ref(3)
const connected = ref(false)
const playing = ref(false)
const interrupted = ref(-1)
const inspected = ref(3)
let timer
function pause() {
  clearInterval(timer)
  playing.value = false
}
function next() {
  if (cursor.value < 3)
    inspected.value = ++cursor.value
  if (cursor.value >= 3) {
    pause()
    connected.value = false
  }
}
function play() {
  playing.value = true
  timer = setInterval(next, 1850)
}
function begin() {
  close()
  pause()
  cursor.value = inspected.value = 0
  interrupted.value = -1
  connected.value = true
  play()
}
function disconnect() {
  pause()
  connected.value = false
  interrupted.value = cursor.value
  notify('已模拟断开连接，后续只使用普通取样')
}
function useSample() {
  scene.value = 1
  drafts[1] = draft(1)
  go('compare')
}
watch(view, () => {
  pause()
  if (connected.value)
    disconnect()
})
onUnmounted(() => {
  pause()
  clearTimeout(toastTimer)
  window.removeEventListener('hashchange', route)
})
</script>

<template>
  <header class="top">
    <div class="wrap flexline">
      <div class="brand">
        <svg width="36" height="36" viewBox="0 0 54 54" aria-hidden="true"><path d="M5 32C19 31 41 19 34 13C26 6 8 34 19 40C27 45 40 36 49 25M10 47L43 39" stroke="currentColor" fill="none" stroke-width="3.5" stroke-linecap="round" /></svg>
        Avalon <small>Design Feedback</small>
      </div>
      <nav aria-label="原型页面">
        <a v-for="[slug, label, icon] in tabs" :key="slug" :href="`#${slug}`" :aria-current="view === slug ? 'page' : undefined">
          <i :class="icon" />{{ label }}
        </a>
      </nav>
      <div class="toolrow">
        <span class="tag">本地原型 · 0.2</span>
        <button class="iconbtn" aria-label="设计说明" title="设计说明" @click="open('guide')">
          <i class="i-lucide-circle-help" />
        </button>
      </div>
    </div>
  </header>

  <main class="wrap">
    <template v-if="view === 'compare'">
      <div class="pagehead flexline">
        <div class="crumb">
          <span>my-blog</span> / <span>avalon</span> /
          <label class="switcher">
            {{ active.name }} <i class="i-lucide-chevron-down" />
            <select v-model="scene" aria-label="切换示例"><option v-for="(s, i) in scenes" :key="i" :value="i">{{ s.name }}</option></select>
          </label>
        </div>
        <small><i class="i-lucide-monitor" />1440 × 862 <span class="muted">·</span> 浅色</small>
      </div>
      <div class="layout">
        <Compare :item="active" />
        <aside class="rail">
          <div class="flexline">
            <h2>本次改动</h2><small>已选 {{ current.selected.length }} / {{ active.changes.length }}</small>
          </div>
          <p class="source">
            <i class="i-lucide-file-code-2" />{{ active.file }}
          </p>
          <label v-for="([sel, prop, from, to], i) in active.changes" :key="i" class="change">
            <input v-model="current.selected" type="checkbox" :value="i">
            <span><b>{{ prop }}</b><small>{{ sel }}</small><code>{{ from }} <i class="i-lucide-arrow-right" /> <strong>{{ to }}</strong></code></span>
          </label>
          <label class="rowlabel">应用范围
            <select v-model="current.scope">
              <option v-for="s in ['仅此组件', '全站导航', '仅桌面', '仅手机', '仅供讨论']" :key="s">{{ s }}</option>
            </select>
          </label>
          <label class="note">设计批注<textarea v-model="current.note" maxlength="360" rows="3" placeholder="希望改哪里？哪些地方保持不变？" /></label>
          <label class="attach"><input v-model="current.include" :disabled="!complete" type="checkbox">附上局部对照图</label>
          <small v-if="!complete" class="helper">对照图包含未选中的改动，本次只保存勾选的属性。</small>
          <div class="savebar">
            <button class="primary wide" :disabled="!current.selected.length" @click="save">
              保存演示反馈<i class="i-lucide-arrow-right" />
            </button>
          </div>
        </aside>
      </div>
    </template>

    <template v-if="view === 'capture'">
      <div class="pagehead flexline">
        <div class="crumb">
          <span>my-blog</span> / <span>avalon</span> / <strong>双语导航</strong>
        </div>
        <button class="subtle" @click="open('guide')">
          <i class="i-lucide-book-open" />采集原理
        </button>
      </div>
      <div class="layout capture">
        <section class="pad">
          <div class="flexline">
            <h2>采集回放</h2>
            <span class="tag">{{ connected ? '模拟连接中' : cursor === 3 ? '回放结束' : '普通取样' }}</span>
          </div>
          <div class="livebox">
            <div class="sample">
              <div v-for="([en, zh]) in [['Camelot', '主页'], ['Avalon', '花园'], ['Blog', '手记']]" :key="en">
                {{ en }}<small :style="{ fontSize: `${parseFloat(steps[inspected][0]) * 1.65}px` }">{{ zh }}</small>
              </div>
            </div>
            <small>排版放大示意 · {{ steps[inspected][0] }}</small>
          </div>
          <div class="flexline playback">
            <button v-if="cursor === 3" class="primary" @click="open('permission')">
              <i class="i-lucide-play" />重播实验
            </button>
            <template v-else>
              <button class="primary" @click="playing ? pause() : play()">
                {{ playing ? '暂停' : '继续' }}
              </button>
              <button @click="pause(); next()">
                下一步
              </button>
              <button v-if="connected" class="subtle" @click="disconnect">
                模拟断开
              </button>
            </template>
            <small>样本 {{ cursor + 1 }} / 4</small>
          </div>
          <div class="timeline">
            <template v-for="(step, i) in steps.slice(0, cursor + 1)" :key="i">
              <p v-if="i === interrupted + 1 && interrupted !== -1" class="warning">
                连接中断 · 此间可能有遗漏，后续仅模拟定期取样
              </p>
              <button :class="{ selected: inspected === i }" @click="pause(); inspected = i">
                <small>0{{ i + 1 }}</small><code>{{ step[1] }}</code>
                <b>{{ step[0] }}</b><small>{{ interrupted !== -1 && i > interrupted ? '普通取样' : step[3] }}</small>
              </button>
            </template>
          </div>
        </section>
        <aside class="rail">
          <h2>第 {{ inspected + 1 }} 次观察</h2>
          <p class="source">
            .nav-section [lang="zh-CN"]
          </p>
          <div class="readout">
            <small>font-size</small>{{ steps[inspected][0] }}
          </div>
          <p>{{ interrupted !== -1 && inspected > interrupted ? '已失去调试连接。此处仅演示回退到普通取样后读到的计算值。' : steps[inspected][2] }}</p>
          <hr>
          <b>调试器状态</b>
          <p v-if="interrupted !== -1">
            已回退。已取得的记录仍保留，不推断中断期间的操作。
          </p>
          <p v-else-if="cursor === 3">
            已结束。实验中共观察到 1 次样式表通知，4 次主动读取。点击左侧记录可以查看任一步。
          </p>
          <p v-else>
            正在模拟单标签调试。可以暂停逐步查看，也可以模拟调试连接断开。
          </p>
          <button class="primary wide" :disabled="cursor !== 3" @click="useSample">
            对比起点与终点<i class="i-lucide-arrow-right" />
          </button>
          <small class="helper">基于 Chromium 145 的本机实验。回放不申请权限，不会连接你的标签页。</small>
        </aside>
      </div>
    </template>

    <template v-if="view === 'history'">
      <div class="pagehead flexline">
        <div class="crumb">
          <span>my-blog</span> / <strong>反馈历史</strong>
        </div><button class="subtle" @click="open('reset')">
          <i class="i-lucide-rotate-ccw" />重置演示
        </button>
      </div>
      <div class="archive">
        <section class="list">
          <div class="filters">
            <input v-model="query" type="search" placeholder="搜索编号、组件或批注" aria-label="搜索反馈">
            <select v-model="filter" aria-label="筛选状态">
              <option :value="-1">
                全部状态
              </option><option v-for="(s, i) in statuses" :key="s" :value="i">
                {{ s }}
              </option>
            </select>
          </div>
          <button v-for="r in filtered" :key="r.id" :class="{ chosen: selected?.id === r.id }" @click="selected = r">
            <span class="flexline"><code>{{ r.id }}</code><small :class="`s${r.status}`">{{ statuses[r.status] }}</small></span>
            <b>{{ scenes[r.scene].name }} · {{ r.scope }}</b><span class="excerpt">{{ r.note || '无批注' }}</span>
          </button>
          <p v-if="!filtered.length">
            没有匹配的反馈。<button @click="query = ''; filter = -1">
              清空筛选
            </button>
          </p>
        </section>
        <article v-if="selected" class="detail">
          <div class="flexline">
            <h2>{{ scenes[selected.scene].name }}</h2><span class="tag">{{ statuses[selected.status] }}</span>
          </div>
          <small>{{ selected.id }} / {{ selected.time }} / {{ selected.scope }}</small>
          <p>{{ selected.note || '无批注' }}</p>
          <div v-if="selected.include" class="thumbs">
            <figure v-for="(src, i) in [scenes[selected.scene].a, scenes[selected.scene].b]" :key="src">
              <img :src="src" :alt="i ? '调整后' : '调整前'"><figcaption>{{ i ? '调整后' : '调整前' }}</figcaption>
            </figure>
          </div>
          <div v-for="n in selected.selected" :key="n" class="savedrule">
            <code>{{ scenes[selected.scene].changes[n][1] }}</code>
            <code>{{ scenes[selected.scene].changes[n][2] }} → {{ scenes[selected.scene].changes[n][3] }}</code>
          </div>
          <p class="trail">
            {{ selected.events.join(' → ') }}
          </p>
          <div class="toolrow actions">
            <button v-if="selected.status < 2" class="primary" @click="transition(selected.status + 1)">
              {{ selected.status ? '验收通过' : '标记已实现' }}
            </button>
            <button v-if="selected.status" @click="transition(0)">
              重新打开
            </button>
            <button v-if="selected.status === 0" @click="open('withdraw')">
              撤回反馈
            </button>
            <button @click="revisit(selected)">
              复制为草稿
            </button>
          </div>
          <small class="helper">状态只保存在当前浏览器。标记、撤回和重开均不会修改网站。</small>
        </article>
      </div>
    </template>
    <footer class="flexline">
      <span>交互原型 · 仅使用演示记录，不连接 Oracle 反馈库</span><button @click="open('guide')">
        设计说明 ↗
      </button>
    </footer>
  </main>
  <dialog ref="dialog">
    <div class="flexline">
      <h2>{{ { permission: '模拟开启深度采集', guide: '设计说明', reset: '重置本地演示？', withdraw: '撤回这条反馈？' }[modal] }}</h2>
      <button aria-label="关闭" class="iconbtn" @click="close">
        <i class="i-lucide-x" />
      </button>
    </div>
    <template v-if="modal === 'permission'">
      <p>目标为 oracle:3166/avalon 的三个中文导航标题。回放将逐步展示取样值和样式表事件。</p>
      <p>正式版需单独声明调试器权限。设计上仅在主动开始时连接当前标签，结束即断开。若 Chrome 拒绝连接或接管调试，普通取样仍可使用。</p>
      <div class="actions">
        <button @click="close">
          取消
        </button><button class="primary" @click="begin">
          开始演示
        </button>
      </div>
    </template>
    <template v-else-if="modal === 'guide'">
      <h3>01 深度采集 · 观察证据</h3>
      <p>普通版继续使用 DevTools 面板。深度版拟采用独立扩展窗口，通过 <a href="https://developer.chrome.com/docs/extensions/reference/api/debugger" target="_blank" rel="noopener">chrome.debugger</a> 连接目标页。先检查能否连接，遇到 DevTools 占用或断开时保留草稿、标明缺口，回到普通取样。</p>
      <p>本地用 Chromium 145 的两个 CDP 会话实验。一个会话临时调整导航样式，另一个监听 CSS.styleSheetChanged，并在每步后读取实际字号。仅最后一步收到通知。回放时间已拉长，手动逐步读取无法保证短暂改动都能被定时器捕获。</p>
      <h3>02 视觉对比 · 核对效果</h3>
      <p>从面包屑切换三个示例。截图来自真实 Avalon 页面与临时调样，位于同一视口和裁切框。并排模式看整体，拖动分隔线看细节。差异图标出 RGB 任一通道变化超过阈值的像素。它无法区分样式变化和动画。正式版要锁定视口、缩放、滚动和动态内容，不匹配时只允许并排。</p>
      <h3>03 反馈历史 · 人工验收</h3>
      <p>记录使用 DEMO 编号，保存在这个浏览器。正式版拟在 Oracle 按站主身份限制读写，保留基线版本与状态变更日志。待处理可撤回，已实现可验收，已撤回或验收过的记录可重开。重新编辑会形成新草稿。撤回只改变反馈状态，代码回滚需要另行确认。</p>
    </template>
    <template v-else>
      <p>{{ modal === 'reset' ? '仅清除这个浏览器中的原型草稿和演示记录，恢复三条例子。' : '保留样式和批注，状态将变为已撤回。之后可以重新打开，不会回滚代码。' }}</p>
      <div class="actions">
        <button @click="close">
          取消
        </button><button class="primary" @click="modal === 'reset' ? reset() : transition(3)">
          确认{{ modal === 'reset' ? '重置' : '撤回' }}
        </button>
      </div>
    </template>
  </dialog>
  <div v-if="toast" class="toast" role="status">
    {{ toast }}
  </div>
</template>
