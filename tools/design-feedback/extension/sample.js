// Runs in the inspected main frame. Do not collect page text, form values or HTML.
export function sample(target, selected) {
  if (location.origin !== 'http://oracle:3166')
    return { error: '请在 http://oracle:3166 的页面使用此面板。' }

  const nodes = new Map()
  const paths = new Map([
    [document.documentElement, 'html'],
  ])
  function path(el) {
    if (!paths.has(el)) {
      const parent = el.parentElement
      const index = Array.prototype.indexOf.call(parent.children, el) + 1
      paths.set(el, `${path(parent)} > ${el.localName}:nth-child(${index})`)
    }
    return paths.get(el)
  }

  let omitted = 0
  function className(el) {
    return [...el.classList].find(s => /^[a-z_][\w-]{0,35}$/i.test(s))
  }
  function addNode(el) {
    if (!el?.style || el.matches('script, style, link, meta, noscript, template, head, title'))
      return
    const selector = path(el)
    if (selector.length > 640 || nodes.size >= 1500) {
      omitted++
      return
    }
    const name = className(el)
    const short = name
      ? `${el.localName}.${name}`
      : el.localName
    let parent = el.parentElement
    while (parent && !className(parent))
      parent = parent.parentElement
    const area = parent && className(parent)
    const label = (area && area.length + short.length < 46
      ? `.${area} › ${short}`
      : short).slice(0, 50)
    nodes.set(el, { label, selector })
  }
  if (target === 'nav') {
    for (const link of document.querySelectorAll('.site-header .nav-section')) {
      const name = { '/': 'Camelot', '/avalon': 'Avalon', '/posts': 'Blog' }[link.getAttribute('href')]
      if (name) {
        nodes.set(link, { label: name, selector: name })
        for (const [lang, title] of [
          ['en', '英文'],
          ['zh-CN', '中文'],
        ]) {
          const label = `${name} · ${title}`
          nodes.set(link.querySelector(`[lang="${lang}"]`), { label, selector: label })
        }
      }
    }
    if (nodes.size !== 9 || nodes.has(null))
      return { error: '找不到双语导航，请检查当前页面。' }
  }
  else {
    const page = target === 'page'
    const tree = target === 'tree' || target.startsWith('tree:')
    let root = document.documentElement
    if (!page) {
      if (target === 'tree' || target === 'selected') {
        if (!(selected instanceof Element) || !selected.isConnected || selected.getRootNode() !== document)
          return { error: '请先在 Elements 中选中主页面元素，暂不支持 iframe 内部或 Shadow DOM。' }
        target = (tree ? 'tree:' : '') + path(selected)
      }
      root = document.querySelector(tree
        ? target.slice(5)
        : target)
      if (!root || target.length > 500)
        return { error: '目标位置已变化或层级过深，请重新选择。' }
    }
    addNode(root)
    if (page || tree) {
      for (const el of root.querySelectorAll('*'))
        addNode(el)
    }
    if (!nodes.size)
      return { error: '找不到可取样的样式元素。' }
  }
  const props = ('font-family font-size font-weight font-style text-align line-height letter-spacing word-spacing white-space color background-color opacity display visibility position top left bottom right z-index width height max-width min-width max-height min-height align-items align-content justify-content justify-items flex-direction flex-wrap flex-grow flex-shrink grid-template-columns grid-template-rows row-gap column-gap border-radius border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius box-shadow text-shadow transform translate rotate scale object-fit object-position filter backdrop-filter aspect-ratio flex-basis order text-decoration-line text-decoration-color text-transform vertical-align cursor pointer-events fill stroke stroke-width overflow-x overflow-y').split(' ')
  for (const side of ['left', 'right', 'top', 'bottom'])
    props.push(`margin-${side}`, `padding-${side}`, `border-${side}-width`, `border-${side}-color`, `border-${side}-style`)
  const allowed = new Set(props)
  const values = {}
  let skipped = 0
  function clean(v) {
    return v && v.length <= 240 && !/url\s*\(|data:|https?:/i.test(v)
      ? v
      : null
  }
  function declarations(style, source, labels) {
    if (source.length > 700)
      return
    for (const property of style) {
      if (!allowed.has(property))
        continue
      const suffix = style.getPropertyPriority(property)
        ? ' !important'
        : ''
      const value = clean(style.getPropertyValue(property) + suffix)
      if (value) {
        const key = JSON.stringify(['rule', source, property])
        values[key] = {
          kind: 'rule',
          source,
          property,
          value,
          labels,
        }
      }
    }
  }
  const counts = new Map()
  function walk(rules, prefix) {
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        const selector = rule.selectorText
        if (selector.length > 200 || /url\(|https?:|data:/i.test(selector))
          continue
        const base = `${prefix} · ${selector}`
        const count = (counts.get(base) || 0) + 1
        counts.set(base, count)
        const labels = []
        try {
          for (const el of document.querySelectorAll(selector)) {
            if (nodes.has(el))
              labels.push(nodes.get(el).label)
          }
        }
        catch { continue }
        // Keep unmatched declarations locally too. Hovering or toggling a class
        // changes the match set, not the declaration itself.
        const sampleLabels = [
          ...new Set(labels),
        ].slice(0, 11)
        if (labels.length > sampleLabels.length)
          sampleLabels.push(`共匹配 ${labels.length} 个元素`)
        declarations(rule.style, base + (count > 1
          ? ` #${count}`
          : ''), sampleLabels)
      }
      else if (rule.cssRules) {
        walk(rule.cssRules, `${prefix} · ${rule.conditionText || rule.name || 'group'}`)
      }
    }
  }
  for (const sheet of document.styleSheets) {
    if (sheet.disabled)
      continue
    try {
      const id = sheet.ownerNode?.dataset?.viteDevId || (sheet.href && new URL(sheet.href).pathname)
      const name = id?.split('?')[0].split('/').pop() || 'style'
      walk(sheet.cssRules, name)
    }
    catch { skipped++ }
  }
  // Send one compact row per element across the DevTools bridge.
  const computed = {}
  for (const [el, { label, selector }] of nodes) {
    declarations(el.style, `${selector} · element.style`, [label])
    const style = getComputedStyle(el)
    computed[selector] = {
      label,
      values: props.map(property => clean(style.getPropertyValue(property))),
    }
  }
  const meta = {
    path: location.pathname,
    width: innerWidth,
    height: innerHeight,
    theme: document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light',
    target,
    loaded: performance.timeOrigin,
  }
  return {
    meta,
    values,
    computed,
    props,
    skipped,
    omitted,
    size: nodes.size,
  }
}

export function diff(before, after) {
  const result = []
  for (const key of new Set([
    ...Object.keys(before),
    ...Object.keys(after),
  ])) {
    const old = before[key]
    const next = after[key]
    if (old?.value === next?.value)
      continue
    const { kind, source, property, labels } = next || old
    result.push({
      key,
      kind,
      source,
      property,
      labels,
      before: old?.value ?? null,
      after: next?.value ?? null,
    })
  }
  return result.sort((a, b) => a.kind === b.kind
    ? 0
    : a.kind === 'rule'
      ? -1
      : 1)
}

// Compare the same DOM positions only. A newly mounted component has no baseline.
export function changes(before, after) {
  const rows = diff(before.values, after.values).filter((row) => {
    if (row.source.endsWith(' · element.style')) {
      const selector = row.source.slice(0, -' · element.style'.length)
      if (!before.computed[selector] || !after.computed[selector])
        return false
    }
    if (!row.labels.length)
      row.labels = before.values[row.key]?.labels || []
    return row.labels.length > 0
  })
  for (const [source, current] of Object.entries(after.computed)) {
    const prior = before.computed[source]
    if (!prior)
      continue
    for (let i = 0; i < after.props.length; i++) {
      const value = current.values[i]
      if (prior.values[i] === value)
        continue
      const property = after.props[i]
      rows.push({
        key: JSON.stringify(['computed', source, property]),
        kind: 'computed',
        source,
        labels: [current.label],
        property,
        before: prior.values[i],
        after: value,
      })
    }
  }
  return rows
}
