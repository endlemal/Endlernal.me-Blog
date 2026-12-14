/* global chrome */
import { changes, sample } from './sample.js'

const $ = id => document.getElementById(id)
const endpoint = 'http://oracle:3166/__feedback/'
let session
let ticket
let image = ''
let loadingImage = false

const modes = {
  page: ['整个页面', '直接开始取样，随后自由调整导航、照片或正文。无需预选元素。', '按所选规则'],
  tree: ['选中元素及其子元素', '先在 Elements 选中容器，开始后可调整它和内部的元素。', '按所选规则'],
  selected: ['仅选中元素', '先在 Elements 选中要调整的元素。取样期间会一直跟踪这个位置。', '仅此元素'],
  nav: ['双语导航', '同时对照三个菜单项和中英文标题，附排版示意。', '全站导航'],
}
function hint() {
  const [title, text] = modes[$('target').value]
  $('heading').textContent = title
  $('hint').textContent = text
}
$('target').onchange = hint
hint()

function warning(message = '') {
  $('alert').textContent = message
  $('alert').hidden = !message
}

function inspect(target) {
  return new Promise((resolve, reject) => {
    const expression = `(${sample.toString()})(${JSON.stringify(target)},typeof $0==="undefined"?null:$0)`
    chrome.devtools.inspectedWindow.eval(expression, (snapshot, exception) => {
      if (exception || !snapshot || snapshot.error)
        reject(new Error(snapshot?.error || '无法读取页面，请切回 oracle:3166 并检查选中的元素。'))
      else resolve(snapshot)
    })
  })
}

function state(text, live = false) {
  $('state').textContent = text
  $('state').classList.toggle('live', live)
}

function chosen() {
  return session.rows.filter(row => session.checked.get(row.key))
}

function updateCount() {
  const n = chosen().length
  $('count').textContent = `已选 ${n} 项`
  $('limit').hidden = n <= 120
  $('uncheck').hidden = !n
  $('save').disabled = !n || n > 120 || loadingImage || !session.version || session.stale || session.sending
  $('export').disabled = !n || loadingImage || session.sending
}

function element(tag, text) {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}

function renderRow(row) {
  const label = element('label', '')
  label.className = 'change'
  const input = document.createElement('input')
  input.type = 'checkbox'
  if (!session.checked.has(row.key))
    session.checked.set(row.key, row.kind === 'rule')
  input.checked = session.checked.get(row.key)
  input.onchange = () => {
    session.checked.set(row.key, input.checked)
    updateCount()
  }
  const delta = element('span', `${row.before ?? '未声明'}  →  `)
  delta.append(element('em', row.after ?? '已移除'))
  label.append(input, element('b', row.property), delta)
  return label
}

// Preview numeric typography only. Do not copy page markup or arbitrary CSS into DevTools.
function titles(snapshot, caption) {
  const box = element('div', '')
  const nav = element('nav', '')
  box.append(element('label', caption), nav)
  function apply(node, label, properties) {
    for (const property of properties) {
      const v = snapshot.computed[label]?.values[snapshot.props.indexOf(property)]
      if (/^-?[\d.]+px$/.test(v) && Math.abs(Number.parseFloat(v)) <= 80)
        node.style.setProperty(property, v)
    }
  }
  for (const [name, label] of [
    ['Camelot', '主页'],
    ['Avalon', '花园'],
    ['Blog', '手记'],
  ]) {
    const group = element('span', '')
    const en = element('b', name)
    const zh = element('small', label)
    apply(group, name, ['row-gap'])
    apply(en, `${name} · 英文`, ['font-size', 'line-height', 'letter-spacing'])
    apply(zh, `${name} · 中文`, [
      'font-size',
      'line-height',
      'letter-spacing',
      'padding-left',
    ])
    group.append(en, zh)
    nav.append(group)
  }
  return box
}

function renderGroups(rows, container, more) {
  const limit = session.limits[container]
  const groups = new Map()
  for (const row of rows.slice(0, limit)) {
    if (!groups.has(row.source)) {
      const group = element('div', '')
      group.className = 'group'
      const path = row.source.split(' > ')
      const local = path.length > 1 && (row.kind === 'computed' || row.source.endsWith(' · element.style'))
      const caption = row.labels.join('、')
      const short = path.length > 3
        ? `… > ${path.slice(-2).join(' > ')}`
        : row.source
      const title = element('strong', local ? caption : row.source)
      title.title = row.source
      const labels = element('small', local ? short : caption)
      labels.title = row.source
      group.append(title, labels)
      groups.set(row.source, group)
    }
    groups.get(row.source).append(renderRow(row))
  }
  $(container).replaceChildren(...groups.values())
  $(more).hidden = rows.length <= limit
}
for (const [button, container] of [
  ['moreRules', 'rows'],
  ['moreComputed', 'derived'],
]) {
  $(button).onclick = () => {
    session.limits[container] += 60
    render()
  }
}
$('uncheck').onclick = () => {
  for (const row of session.rows)
    session.checked.set(row.key, false)
  render()
}
function render() {
  const { target } = session.base.meta
  const { path, width, height, theme } = session.base.meta
  const { size, skipped, omitted } = session.last
  $('context').textContent = [
    path,
    `${width} × ${height}`,
    theme === 'dark'
      ? '深色'
      : '浅色',
    `${size} 个元素`,
    skipped
      ? `跳过 ${skipped} 份不可读样式表`
      : '',
    omitted
      ? `已达数量或层级限制，跳过 ${omitted} 个元素，可改用局部取样`
      : '',
  ].filter(Boolean).join('  ·  ')
  if (target === 'nav') {
    $('comparison').hidden = false
    $('comparison').replaceChildren(titles(session.base, '取样前 · 排版示意'), titles(session.last, '当前视口 · 排版示意'))
  }
  const rules = session.rows.filter(row => row.kind === 'rule')
  const computed = session.rows.filter(row => row.kind === 'computed')
  renderGroups(rules, 'rows', 'moreRules')
  renderGroups(computed, 'derived', 'moreComputed')
  const affected = new Set(computed.map(row => row.source)).size
  $('computedTitle').textContent = `计算值变化 · ${affected} 个元素 / ${computed.length} 项`
  $('status').textContent = rules.length
    ? `CSS 声明变化 · ${rules.length} 项`
    : computed.length ? '只有计算值变化，请展开下方列表选取。' : '没有净变化。可切回 Elements 调整样式。'
  $('historyTitle').textContent = `最近取样 · ${session.log.length} 条`
  $('history').replaceChildren(...session.log.map(t => element('p', t)))
  updateCount()
}

function pause(s) {
  s.live = false
  clearInterval(s.timer)
  $('stop').hidden = true
  state('已暂停 · 仅本机')
}

async function tick(s) {
  if (s !== session || !s.live || s.pending)
    return s.pending
  s.pending = inspect(s.base.meta.target).then((current) => {
    if (s !== session || !s.live)
      return
    if (JSON.stringify(current.meta) !== JSON.stringify(s.base.meta))
      throw new Error('页面、窗口、主题或加载时间已变。已暂停，请导出上一次结果后重新取样。')
    const updates = changes(s.last, current)
    if (!updates.length && current.size === s.last.size && current.omitted === s.last.omitted && current.skipped === s.last.skipped)
      return
    const ms = Date.now() - s.start
    for (const row of updates) {
      const steps = s.history.get(row.key) || []
      steps.push({ ms, value: row.after })
      s.history.set(row.key, steps.slice(-30))
      if (row.kind === 'rule') {
        s.log.unshift(`+${(ms / 1000).toFixed(1)}s · ${row.property} ${row.before ?? '∅'} → ${row.after ?? '∅'} · ${row.source}`)
        s.log.length = Math.min(s.log.length, 50)
      }
    }
    s.rows = changes(s.base, current)
    s.last = current
    render()
  }).catch((e) => {
    if (s !== session)
      return
    pause(s)
    warning(e.message)
  }).finally(() => { s.pending = null })
  return s.pending
}

$('start').onclick = async () => {
  $('start').disabled = true
  warning()
  try {
    $('target').disabled = true
    const mode = $('target').value
    const base = await inspect(mode)
    let version
    try {
      const res = await fetch(`${endpoint}version`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
      })
      if (res.ok)
        version = (await res.json()).version
    }
    catch { /* Offline export remains available. */ }
    const s = {
      base,
      last: base,
      version,
      live: true,
      start: Date.now(),
      rows: [],
      checked: new Map(),
      limits: { rows: 60, derived: 60 },
      log: [],
      history: new Map(),
    }
    session = s
    $('start').hidden = $('empty').hidden = true
    $('workspace').hidden = $('stop').hidden = $('reset').hidden = false
    $('scope').value = modes[mode][2]
    if (!version)
      warning('Oracle 暂不可写，仍可取样并导出 JSON。')
    render()
    state('取样中 · 仅本机', true)
    s.timer = setInterval(tick, 850, s)
  }
  catch (e) { warning(e.message) }
  finally {
    $('start').disabled = false
    $('target').disabled = !!session
  }
}

$('stop').onclick = async () => {
  await tick(session)
  pause(session)
}
document.addEventListener('visibilitychange', () => {
  if (session?.live && !document.hidden)
    tick(session)
})
$('reset').onclick = () => {
  if (session?.timer)
    clearInterval(session.timer)
  location.reload()
}
$('detach').onclick = () => {
  image = ''
  $('file').value = ''
  $('preview').hidden = $('detach').hidden = true
  $('preview').removeAttribute('src')
}
$('file').onchange = async () => {
  const file = $('file').files[0]
  $('detach').click()
  if (!file)
    return
  if (file.type !== 'image/png' || file.size > 1024 * 1024)
    return warning('请选择不超过 1 MB 的 PNG 局部截图。')
  loadingImage = true
  updateCount()
  const reader = new FileReader()
  reader.onload = () => {
    image = reader.result
    $('preview').src = image
    $('preview').hidden = $('detach').hidden = false
  }
  reader.onerror = () => warning('图片读取失败，请重新选择。')
  reader.onloadend = () => {
    loadingImage = false
    updateCount()
  }
  reader.readAsDataURL(file)
}

function pack() {
  const data = {
    version: session.version ?? null,
    meta: session.base.meta,
    note: $('note').value.trim(),
    scope: $('scope').value,
    image,
    changes: chosen().map(({ key, ...row }) => ({ ...row, history: session.history.get(key) || [] })),
  }
  const signature = JSON.stringify(data)
  if (ticket?.signature !== signature) {
    ticket = {
      signature,
      request: crypto.randomUUID().replaceAll('-', ''),
    }
  }
  return { ...data, request: ticket.request }
}

$('export').onclick = () => {
  pause(session)
  const url = URL.createObjectURL(new Blob([
    JSON.stringify(pack(), null, 2),
  ], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `avalon-feedback-${Date.now()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
$('save').onclick = async () => {
  // Freeze exactly what the user reviewed, not a fresh set of unchecked changes.
  pause(session)
  const payload = JSON.stringify(pack())
  session.sending = true
  $('workspace').inert = true
  $('reset').disabled = true
  warning()
  state('正在保存…')
  try {
    const res = await fetch(`${endpoint}save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      signal: AbortSignal.timeout(9000),
    })
    if (res.status === 412) {
      session.stale = true
      throw new Error('源码版本已变化，请先导出记录，再重新取样。')
    }
    if (res.status === 403)
      throw new Error('设备身份或扩展来源不匹配，请检查 Tailnet 与安装包。')
    if (!res.ok)
      throw new Error(`保存失败（${res.status}），请重试或导出 JSON。`)
    const { id } = await res.json()
    if (!/^AV-[A-F0-9]{12}$/.test(id))
      throw new Error('回执无效，请重试。')
    state('已保存')
    $('workspace').hidden = true
    $('receipt').hidden = false
    $('number').textContent = id
    $('review').href = `http://oracle:3166/design/feedback.html#history/${id}`
    $('message').value = `请读取 my-blog 设计反馈 ${id}，${$('scope').value === '仅供讨论'
      ? '先评估，不改源码。'
      : '核对影响范围，按批注落实并验证。'}`
  }
  catch (e) {
    state('未确认 · 草稿保留')
    warning(e.name === 'TimeoutError'
      ? '保存超时，可安全重试相同记录。'
      : e.message)
  }
  finally {
    session.sending = false
    $('workspace').inert = false
    $('reset').disabled = false
    updateCount()
  }
}
$('copy').onclick = async () => {
  $('message').select()
  try {
    await navigator.clipboard.writeText($('message').value)
    $('copy').textContent = '已复制'
  }
  catch { $('copy').textContent = '已选中，请按 Ctrl / ⌘ + C' }
}
