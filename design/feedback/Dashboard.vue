<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import Compare from './Compare.vue'
import './dashboard.css'

const tabs = [
  ['history', '反馈历史', 'i-lucide-history'],
  ['capture', '取样记录', 'i-lucide-radio'],
  ['compare', '视觉对比', 'i-lucide-columns-2'],
]
const labels = {
  pending: '待处理',
  implemented: '已实现',
  accepted: '已验收',
  withdrawn: '已撤回',
}
const actions = {
  pending: '重新打开',
  implemented: '标记已实现',
  accepted: '验收通过',
  withdrawn: '撤回反馈',
}
const rows = ref([])
const tab = ref('history')
const selected = ref('')
const record = ref()
const query = ref('')
const filter = ref('')
const loading = ref(false)
const skipped = ref(0)
const problem = ref('')
const offline = ref(false)
const images = ref({})
const imageError = ref('')
const review = ref()
const manual = ref()
const clipboardText = ref('')
const decision = ref('')
const note = ref('')
const saving = ref(false)
const actionError = ref('')
const toast = ref('')
const fileBox = ref()
let epoch = 0
let timer
function link(page, id = selected.value) {
  return `#${page}${id
    ? `/${id}`
    : ''}`
}
function format(iso) {
  return new Date(iso).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
function title(row) {
  const first = row.changes[0]
  const source = first.source.split(' · ')[0]
  return `${source.includes(' > ')
    ? row.path
    : source} · ${first.property}`
}
const value = v => v ?? '未声明'
const filtered = computed(() => rows.value.filter(row =>
  (!filter.value || row.status === filter.value)
  && [
    row.id,
    row.path,
    row.note,
    row.scope,
    ...row.replies,
    ...row.changes.flatMap(c => [
      c.source,
      c.property,
      c.before,
      c.after,
    ]),
  ]
    .join(' ')
    .toLowerCase()
    .includes(query.value.trim().toLowerCase()),
))
const timeline = computed(() => (record.value?.changes ?? []).flatMap((change) => {
  const samples = change.history
  return samples.map((sample, i) => ({
    ...sample,
    property: change.property,
    source: change.source,
    prior: i
      ? samples[i - 1].value
      : change.before,
    truncated: !i && samples.length === 30,
  }))
}).sort((a, b) => a.ms - b.ms))
const pageUrl = computed(() => {
  const path = record.value?.meta.path
  return path && /^\/(?!\/)/.test(path)
    ? path
    : ''
})
const pair = computed(() => images.value.before && images.value.after
  ? { a: images.value.before, b: images.value.after }
  : null)
const exportUrl = computed(() => record.value
  ? `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(record.value, null, 2))}`
  : '')
function notify(text) {
  clearTimeout(timer)
  toast.value = text
  timer = setTimeout(() => toast.value = '', 3200)
}
async function api(path = '', data) {
  const res = await fetch(`/__feedback/records${path}`, {
    method: data ? 'POST' : 'GET',
    headers: {
      'X-Avalon-Panel': '1',
      ...(data
        ? { 'Content-Type': 'application/json' }
        : {}),
    },
    body: data
      ? JSON.stringify(data)
      : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) {
    throw new Error(({
      403: '访问受限。请用站主的 Tailscale 设备打开 http://oracle:3166。',
      404: '未找到反馈或附件，请检查编号。',
      409: '另一台设备已更新状态，请关闭对话框并刷新记录。',
      400: '无法执行这次状态变更，请刷新后再试。',
    })[res.status] || 'Oracle 暂时不可用，请稍后重试。')
  }
  return res
}
function clearImages() {
  for (const url of Object.values(images.value))
    URL.revokeObjectURL(url)
  images.value = {}
  imageError.value = ''
}
async function loadImage(id, name, token) {
  try {
    const blob = await (await api(`/${id}/${name}`)).blob()
    if (token === epoch)
      images.value[name] = URL.createObjectURL(blob)
  }
  catch {
    if (token === epoch)
      imageError.value = '图片暂时无法读取，请刷新重试。'
  }
}
async function loadDetail(id) {
  const token = ++epoch
  clearImages()
  record.value = null
  selected.value = id
  problem.value = ''
  if (!id)
    return
  try {
    const item = await (await api(`/${id}`)).json()
    if (token !== epoch)
      return
    record.value = item
    const summary = rows.value.find(r => r.id === id)
    if (summary)
      summary.status = item.status
    if (item.attachment)
      loadImage(id, 'detail', token)
    if (item.evidence?.pair) {
      loadImage(id, 'before', token)
      loadImage(id, 'after', token)
    }
  }
  catch (e) {
    if (token === epoch)
      problem.value = e.message
  }
}
function route() {
  if (review.value?.open)
    review.value.close()
  const [page, id] = location.hash.slice(1).split('/')
  tab.value = tabs.some(t => t[0] === page)
    ? page
    : 'history'
  if (loading.value || offline.value)
    return
  const target = id || filtered.value[0]?.id || ''
  if (target && !rows.value.some(row => row.id === target)) {
    loadDetail('')
    problem.value = '未找到这个反馈编号。'
    return
  }
  if (target && !filtered.value.some(row => row.id === target)) {
    filter.value = ''
    query.value = ''
  }
  if (target !== selected.value || !record.value)
    loadDetail(target)
  else if (fileBox.value)
    fileBox.value.scrollTop = 0
}
async function refresh() {
  loading.value = true
  problem.value = ''
  try {
    const data = await (await api()).json()
    rows.value = data.rows
    skipped.value = data.skipped
    offline.value = false
  }
  catch (e) {
    offline.value = true
    problem.value = e.message
  }
  finally { loading.value = false }
  if (!offline.value) {
    record.value = null
    route()
  }
}
watch([filter, query], () => {
  if (filtered.value.some(r => r.id === selected.value))
    return
  const id = filtered.value[0]?.id || ''
  history.replaceState(null, '', link(tab.value, id))
  loadDetail(id)
})
function propose(status) {
  actionError.value = ''
  decision.value = status
  note.value = ''
  review.value.showModal()
}
async function confirm() {
  const item = record.value
  if (!item || saving.value)
    return
  saving.value = true
  actionError.value = ''
  try {
    const result = await (await api(`/${item.id}/review`, {
      revision: item.events.length,
      status: decision.value,
      note: note.value,
    })).json()
    filter.value = ''
    Object.assign(item, result)
    const summary = rows.value.find(r => r.id === item.id)
    summary.status = result.status
    summary.replies = result.events.map(event => event.note)
    review.value.close()
    notify(`${item.id} · ${labels[result.status]}`)
  }
  catch (e) { actionError.value = e.message }
  finally { saving.value = false }
}
async function handoff() {
  const item = record.value
  const message = `请读取 my-blog 设计反馈 ${item.id}，${item.scope === '仅供讨论' || item.status !== 'pending'
    ? '先评估，不改源码。'
    : '核对影响范围，按批注和最新验收意见落实并验证。'}`
  // Clipboard API is unavailable on some Tailnet HTTP origins.
  const text = document.createElement('textarea')
  text.value = message
  document.body.append(text)
  text.select()
  try {
    if (navigator.clipboard)
      await navigator.clipboard.writeText(message)
    else if (!document.execCommand('copy'))
      throw new Error()
    notify('已复制交接语')
  }
  catch {
    clipboardText.value = message
    manual.value.showModal()
    await nextTick()
    manual.value.querySelector('textarea').select()
  }
  finally { text.remove() }
}
function chooseTabCompare() {
  location.hash = link('compare')
}
function choose(id) {
  location.hash = link(tab.value, id)
  if (window.innerWidth <= 850)
    nextTick(() => document.querySelector('.record-pane')?.scrollIntoView())
}
window.addEventListener('hashchange', route)
onUnmounted(() => {
  epoch++
  clearTimeout(timer)
  clearImages()
  window.removeEventListener('hashchange', route)
})
refresh()
</script>

<template>
  <header class="top">
    <div class="wrap">
      <div class="brand">
        <svg width="36" height="36" viewBox="0 0 54 54" aria-hidden="true"><path d="M5 32C19 31 41 19 34 13C26 6 8 34 19 40C27 45 40 36 49 25M10 47L43 39" stroke="currentColor" fill="none" stroke-width="3.5" stroke-linecap="round" /></svg>
        Avalon <small>Design Feedback</small>
      </div>
      <nav aria-label="反馈管理">
        <a v-for="[slug, name, icon] in tabs" :key="slug" :href="link(slug)" :aria-current="tab === slug ? 'page' : undefined"><i :class="icon" />{{ name }}</a>
      </nav>
      <div class="toolrow">
        <span class="tag" :class="{ lost: offline }">{{ loading ? '同步中' : offline ? '未连接' : 'Oracle' }}</span>
        <button class="iconbtn" :disabled="loading || saving" aria-label="刷新记录" title="刷新记录" @click="refresh">
          <i class="i-lucide-refresh-cw" />
        </button>
      </div>
    </div>
  </header>
  <main class="wrap desk">
    <div class="pagehead flexline">
      <div class="crumb">
        <span>my-blog</span> / <strong>设计反馈</strong><small>{{ filtered.length }} 条</small>
      </div>
      <a v-if="pageUrl" :href="pageUrl" target="_blank" rel="noopener" class="subtle">打开 {{ pageUrl }} <i class="i-lucide-arrow-up-right" /></a>
    </div>
    <p v-if="skipped" class="warning">
      {{ skipped }} 条记录无法读取，已跳过。原文件已保留。
    </p>
    <div v-if="offline" class="placeholder">
      <p role="alert">
        {{ problem }}
      </p><button class="primary" @click="refresh">
        重试
      </button>
    </div>
    <div v-else class="archive">
      <aside class="list">
        <div class="filters">
          <input v-model="query" type="search" aria-label="搜索反馈" placeholder="编号、样式或批注">
          <select v-model="filter" aria-label="筛选状态">
            <option value="">
              全部状态
            </option><option v-for="(label, key) in labels" :key="key" :value="key">
              {{ label }}
            </option>
          </select>
        </div>
        <button v-for="r in filtered" :key="r.id" :class="{ chosen: selected === r.id }" :aria-pressed="selected === r.id" @click="choose(r.id)">
          <span class="flexline"><code>{{ r.id }}</code><small :class="`state-${r.status}`">{{ labels[r.status] }}</small></span>
          <b>{{ title(r) }}</b>
          <span class="flexline"><span class="excerpt">{{ r.changes[0].before ?? '新增' }} → {{ r.changes[0].after ?? '移除' }}{{ r.changes.length > 1 ? ` 等 ${r.changes.length} 项` : '' }}</span><small>{{ format(r.savedAt) }}</small></span>
        </button>
        <p v-if="!loading && !filtered.length" class="helper">
          {{ rows.length ? '没有匹配的反馈。' : '还没有提交记录。' }} <button v-if="rows.length" @click="query = ''; filter = ''">
            清除筛选
          </button>
        </p>
      </aside>
      <div class="record-pane">
        <p v-if="problem" role="alert" class="placeholder">
          {{ problem }}
        </p>
        <p v-else-if="!record" class="placeholder">
          {{ loading || selected ? '读取中…' : '从左侧选择一条反馈' }}
        </p>
        <article v-else :key="record.id + tab" ref="fileBox" class="detail">
          <div class="flexline record-head">
            <h2>{{ record.id }}</h2><span class="tag" :class="`state-${record.status}`">{{ labels[record.status] }}</span>
            <button class="iconbtn" title="复制交接语" aria-label="复制交接语" @click="handoff">
              <i class="i-lucide-copy" />
            </button>
            <a :href="exportUrl" :download="`${record.id}.json`" class="iconbtn" title="下载记录 JSON" aria-label="下载记录 JSON"><i class="i-lucide-download" /></a>
          </div>
          <small>{{ record.meta.path }} · {{ record.meta.width }} × {{ record.meta.height }} · {{ record.meta.theme === 'dark' ? '深色' : '浅色' }} · {{ record.scope }} · {{ format(record.savedAt) }}</small>
          <template v-if="tab === 'history'">
            <p v-if="record.note" class="memo">
              {{ record.note }}
            </p>
            <div class="rule-summary">
              <div v-for="(c, idx) in record.changes" :key="idx" class="rule-item">
                <div class="flexline">
                  <code>{{ c.property }}</code><span><code>{{ value(c.before) }}</code> → <code class="new-value">{{ value(c.after) }}</code></span>
                </div>
                <small>{{ c.kind === 'computed' ? '计算值' : 'CSS' }} · {{ c.source }}</small>
                <small v-if="c.labels.length">{{ c.labels.join('、') }}</small>
              </div>
            </div>
            <button v-if="pair" class="proofs" @click="chooseTabCompare">
              <figure v-for="(src, i) in [pair.a, pair.b]" :key="src">
                <img :src="src" :alt="i ? '调整后截图' : '调整前截图'"><figcaption>{{ i ? '调整后' : '调整前' }}</figcaption>
              </figure>
            </button>
            <p v-if="record.evidence" class="verification">
              {{ record.evidence.note }}
            </p>
            <div class="deep-links">
              <a v-if="pair" :href="link('compare')"><i class="i-lucide-columns-2" />滑动对比</a>
              <a :href="link('capture')"><i class="i-lucide-activity" />取样记录 · {{ timeline.length }}</a>
              <small v-if="!record.evidence?.pair && !record.attachment">无截图</small>
            </div>
            <details v-if="record.evidence" class="patch">
              <summary>Jujutsu 代码差异 <code>{{ record.evidence.from }} → {{ record.evidence.to }}</code></summary>
              <pre><span v-for="(line, i) in record.evidence.diff.split('\n')" :key="i" :class="{ added: line.startsWith('+'), removed: line.startsWith('-') }">{{ line }}{{ '\n' }}</span></pre>
            </details>
            <details class="journal" open>
              <summary>处理记录</summary>
              <div><small>{{ format(record.savedAt) }}</small><span>提交反馈</span></div>
              <div v-for="(event, i) in record.events" :key="i">
                <small>{{ format(event.at) }}</small><span>{{ event.status === 'pending' ? '重新打开' : labels[event.status] }}</span>
                <p v-if="event.note">
                  {{ event.note }}
                </p>
              </div>
            </details>
            <details>
              <summary>取样环境</summary>
              <small>源码版本 {{ record.version }} · 取样目标 {{ record.meta.target }}</small>
            </details>
          </template>
          <template v-else-if="tab === 'capture'">
            <h3>已保存的样式变化</h3>
            <p>按开始取样后的时间排列。只包含当时勾选的属性，每项最多保留最近 30 次变化。</p>
            <div v-for="(s, i) in timeline" :key="i" class="step">
              <small>+{{ (s.ms / 1000).toFixed(3) }}s</small>
              <div><b>{{ s.property }}</b><code>{{ s.truncated ? `起始值 ${value(s.prior)}` : value(s.prior) }} → {{ value(s.value) }}</code><small>{{ s.source }}</small></div>
            </div>
            <p v-if="!timeline.length">
              这条反馈没有附带中间取样记录。
            </p>
          </template>
          <template v-else>
            <Compare v-if="pair" :item="pair" />
            <p v-else-if="record.evidence?.pair && !imageError">
              正在读取对照图…
            </p>
            <p v-else>
              没有成对的验证截图，无法进行像素对比。可在反馈历史查看属性差异。
            </p>
          </template>
          <p v-if="imageError" class="warning">
            {{ imageError }}
          </p>
          <figure v-if="images.detail && tab !== 'capture'" class="attachment">
            <a :href="images.detail" target="_blank" rel="noopener"><img :src="images.detail" alt="提交时附带的截图"></a><figcaption>提交时的附件 · 点击放大</figcaption>
          </figure>
        </article>
        <div v-if="record" class="actions review-actions">
          <a v-if="tab !== 'history'" :href="link('history')" class="subtle">返回详情</a>
          <button v-if="record.status === 'pending'" @click="propose('withdrawn')">
            撤回反馈
          </button>
          <button v-else @click="propose('pending')">
            重新打开
          </button>
          <button v-if="record.status === 'pending'" class="primary" @click="propose('implemented')">
            标记已实现
          </button>
          <button v-if="record.status === 'implemented'" class="primary" @click="propose('accepted')">
            验收通过
          </button>
        </div>
      </div>
    </div>
    <footer class="flexline">
      <span>Oracle · 仅站主可见</span><a href="/__feedback/">扩展安装与更新 ↗</a>
    </footer>
  </main>
  <dialog ref="manual">
    <label>请手动复制交接语<textarea :value="clipboardText" readonly rows="4" /></label>
    <div class="actions">
      <button @click="manual.close()">
        关闭
      </button>
    </div>
  </dialog>
  <dialog ref="review" @cancel="saving && $event.preventDefault()">
    <form @submit.prevent="confirm">
      <h2>{{ actions[decision] }} · {{ record?.id }}</h2>
      <p>{{ decision === 'withdrawn' ? '保留反馈和附件，可以重新打开。' : decision === 'pending' ? '反馈将回到待处理，建议说明还需要调整的地方。' : '此次操作会写入 Oracle 的处理记录。' }} 状态变更不会修改或回滚代码。</p>
      <label>处理意见（可选）<textarea v-model="note" maxlength="600" rows="3" :disabled="saving" /></label>
      <p v-if="actionError" role="alert" class="warning">
        {{ actionError }}
      </p>
      <div class="actions">
        <button type="button" :disabled="saving" @click="review.close()">
          取消
        </button><button class="primary" :disabled="saving">
          确认{{ actions[decision] }}
        </button>
      </div>
    </form>
  </dialog>
  <div v-if="toast" role="status" class="toast">
    {{ toast }}
  </div>
</template>
