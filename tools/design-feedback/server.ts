import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { get } from 'node:http'
import { isIP } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { folder, jsonFile, Rejection, reviews, updateReview, validId } from './review'

const origin = 'chrome-extension://mggkinhjlfnodoeebajfhdnhbgkiflkd'
const storage = join(homedir(), '.local/share/my-blog/design-feedback')
const root = join(import.meta.dirname, 'extension')
const limit = 1600 * 1024
const digest = (s: string) => createHash('sha256').update(s).digest('hex')

function localAPI(path: string): Promise<Record<string, Record<string, number>>> {
  return new Promise((resolve, reject) => {
    const req = get({
      socketPath: '/var/run/tailscale/tailscaled.sock',
      path: `/localapi/v0/${path}`,
      headers: { Host: 'local-tailscaled.sock' },
    }, (res) => {
      let data = ''
      res.setEncoding('utf8')
      res.on('data', chunk => data += chunk)
      res.on('error', reject)
      res.on('end', () => {
        try {
          if (res.statusCode !== 200)
            throw new Rejection(403)
          resolve(JSON.parse(data))
        }
        catch (e) { reject(e) }
      })
    })
    req.setTimeout(2500, () => req.destroy(new Error('Identity timeout')))
    req.on('error', reject)
  })
}

// Only the local Caddy reverse proxy supplies the Tailnet peer's address.
async function authorize(req: IncomingMessage) {
  const ip = req.headers['x-forwarded-for']
  if (req.socket.remoteAddress !== '127.0.0.1' || typeof ip !== 'string' || !isIP(ip))
    throw new Rejection(403)
  const addr = isIP(ip) === 6
    ? `[${ip}]:1`
    : `${ip}:1`
  const [local, remote] = await Promise.all([
    localAPI('status?peers=false'),
    localAPI(`whois?addr=${encodeURIComponent(addr)}`),
  ])
  if (!local.Self?.UserID || local.Self.UserID !== remote.UserProfile?.ID || local.Self.UserID !== remote.Node?.User)
    throw new Rejection(403)
}

function version(project: string) {
  const hash = createHash('sha256')
  for (const dir of ['src', 'pages']) {
    for (const file of readdirSync(join(project, dir), { recursive: true, encoding: 'utf8' }).sort()) {
      if (/\.(?:ts|css|md|vue)$/.test(file))
        hash.update(`${dir}/${file}`).update(readFileSync(join(project, dir, file)))
    }
  }
  return hash.digest('hex').slice(0, 16)
}

function check(ok: unknown): asserts ok {
  if (!ok)
    throw new Rejection(400)
}
function str(v: unknown, max: number) {
  check(typeof v === 'string' && v.length <= max && !v.includes('\0'))
  return v
}
function num(v: unknown) {
  check(typeof v === 'number' && Number.isFinite(v) && v >= 0)
  return v
}
function object(v: unknown) {
  check(v && typeof v === 'object' && !Array.isArray(v))
  return v as Record<string, unknown>
}
function value(v: unknown) {
  return v === null
    ? null
    : str(v, 260)
}
function change(v: unknown) {
  const row = object(v)
  check(row.kind === 'rule' || row.kind === 'computed')
  check(Array.isArray(row.labels) && row.labels.length <= 12)
  check(Array.isArray(row.history) && row.history.length <= 30)
  const history = row.history.map((item) => {
    const step = object(item)
    return {
      ms: num(step.ms),
      value: value(step.value),
    }
  })
  return {
    kind: row.kind,
    source: str(row.source, 700),
    property: str(row.property, 64),
    labels: row.labels.map(s => str(s, 50)),
    before: value(row.before),
    after: value(row.after),
    history,
  }
}

export function validate(input: unknown) {
  const data = object(input)
  const meta = object(data.meta)
  check(/^[a-f0-9]{32}$/.test(str(data.request, 32)))
  check(/^[a-f0-9]{16}$/.test(str(data.version, 16)))
  check(/^\/[a-z0-9/-]*$/i.test(str(meta.path, 180)))
  check(meta.theme === 'light' || meta.theme === 'dark')
  check([
    '按所选规则',
    '全站导航',
    '仅桌面',
    '仅手机',
    '仅此元素',
    '仅供讨论',
  ].includes(str(data.scope, 30)))
  check(Array.isArray(data.changes) && data.changes.length > 0 && data.changes.length <= 120)
  return {
    request: str(data.request, 32),
    version: str(data.version, 16),
    meta: {
      path: meta.path,
      target: str(meta.target, 500),
      width: num(meta.width),
      height: num(meta.height),
      theme: meta.theme,
    },
    scope: data.scope,
    note: str(data.note, 1200),
    changes: data.changes.map(change),
  }
}

function readImage(data: unknown) {
  if (!data)
    return
  const encoded = str(data, limit)
  check(encoded.startsWith('data:image/png;base64,'))
  const bytes = Buffer.from(encoded.slice(22), 'base64')
  check(bytes.length <= 1024 * 1024 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a')
  return bytes
}

export async function save(input: unknown, current: string, directory = storage) {
  const data = validate(input)
  const image = readImage(object(input).image)
  const id = `AV-${digest(data.request).slice(0, 12).toUpperCase()}`
  const checksum = digest(JSON.stringify(data) + (image?.toString('base64') ?? ''))
  const dest = join(directory, id)
  const existing = async () => {
    const prior = JSON.parse(await readFile(join(dest, 'feedback.json'), 'utf8'))
    if (prior.checksum !== checksum)
      throw new Rejection(409)
    return { id }
  }
  try {
    return await existing()
  }
  catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT')
      throw e
  }
  if (current !== data.version)
    throw new Rejection(412)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const tmp = await mkdtemp(join(directory, '.pending-'))
  try {
    if (image)
      await writeFile(join(tmp, 'detail.png'), image, { mode: 0o600 })
    const record = {
      id,
      savedAt: new Date().toISOString(),
      ...data,
      checksum,
      attachment: image ? 'detail.png' : null,
    }
    await writeFile(join(tmp, 'feedback.json'), `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 })
    await rename(tmp, dest)
    return { id }
  }
  catch (e) {
    if (['EEXIST', 'ENOTEMPTY'].includes((e as NodeJS.ErrnoException).code ?? ''))
      return existing()
    throw e
  }
  finally { await rm(tmp, { recursive: true, force: true }) }
}

export async function getRecord(directory: string, id: string) {
  const dir = folder(directory, id)
  const record = await jsonFile(join(dir, 'feedback.json'))
  if (!record || record.id !== id)
    throw new Rejection(404)
  const { meta, changes, version, scope, note } = validate(record)
  const { events, status } = await reviews(dir)
  const evidence = await jsonFile(join(dir, 'implementation', 'change.json'))
  return {
    id,
    meta,
    changes,
    version,
    scope,
    note,
    events,
    status,
    evidence,
    savedAt: str(record.savedAt, 40),
    attachment: record.attachment === 'detail.png',
  }
}

export async function listRecords(directory: string) {
  const rows = []
  let skipped = 0
  const entries = await readdir(directory, { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT')
      return []
    throw error
  })
  for (const entry of entries) {
    if (!entry.isDirectory() || !validId.test(entry.name))
      continue
    try {
      const item = await getRecord(directory, entry.name)
      rows.push({
        id: item.id,
        path: item.meta.path,
        scope: item.scope,
        savedAt: item.savedAt,
        note: item.note,
        replies: item.events.map(event => event.note),
        status: item.status,
        changes: item.changes.map(({ property, source, before, after }) => ({ property, source, before, after })),
      })
    }
    catch { skipped++ }
  }
  return {
    rows: rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    skipped,
  }
}

export function checkPanel(req: Pick<IncomingMessage, 'method' | 'headers'>) {
  const expected = 'http://oracle:3166'
  if (req.headers['x-avalon-panel'] !== '1'
    || (req.headers.origin && req.headers.origin !== expected)
    || (req.method === 'POST' && req.headers.origin !== expected)) {
    throw new Rejection(403)
  }
}

async function body(req: IncomingMessage, max: number) {
  if (req.headers['content-type'] !== 'application/json')
    throw new Rejection(415)
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > max)
      throw new Rejection(413)
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }
  catch { throw new Rejection(400) }
}

async function panel(req: IncomingMessage, res: ServerResponse, path: string) {
  checkPanel(req)
  await authorize(req)
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  if (path === '/records' && req.method === 'GET') {
    res.end(JSON.stringify(await listRecords(storage)))
    return
  }
  const match = /^\/records\/(AV-[A-F0-9]{12})(?:\/(review|detail|before|after))?$/.exec(path)
  if (!match)
    throw new Rejection(404)
  const [, id, resource] = match
  if (resource === 'review' && req.method === 'POST') {
    const result = await updateReview(storage, id, await body(req, 8192))
    res.end(JSON.stringify(result))
    return
  }
  if (req.method !== 'GET' || resource === 'review')
    throw new Rejection(405)
  const record = await getRecord(storage, id)
  if (!resource) {
    res.end(JSON.stringify(record))
    return
  }
  const dir = folder(storage, id)
  if (resource === 'detail'
    ? !record.attachment
    : !record.evidence?.pair) {
    throw new Rejection(404)
  }
  const image = await readFile(resource === 'detail'
    ? join(dir, 'detail.png')
    : join(dir, 'implementation', `${resource}.png`))
  res.setHeader('Content-Type', 'image/png')
  res.end(image)
}

async function serve(req: IncomingMessage, res: ServerResponse, project: string) {
  const path = req.url?.split('?')[0]
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  if (path?.startsWith('/records'))
    return panel(req, res, path)
  if (path === '/' && req.method === 'GET') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(await readFile(join(root, '../install.html')))
    return
  }
  if (path === '/preview.png' && req.method === 'GET') {
    res.setHeader('Content-Type', 'image/png')
    res.end(await readFile(join(root, '../preview.png')))
    return
  }
  if (path === '/avalon.zip' && req.method === 'GET') {
    const files = [
      'manifest.json',
      'devtools.html',
      'devtools.js',
      'panel.html',
      'panel.js',
      'panel.css',
      'sample.js',
    ]
    const { stdout } = await promisify(execFile)('python3', [
      '-I',
      '-c',
      'import zipfile,sys\nwith zipfile.ZipFile(sys.stdout.buffer,"w",8) as z:\n for f in sys.argv[1:]: z.write(f)',
      ...files,
    ], { cwd: root, encoding: 'buffer' })
    res.setHeader('Content-Type', 'application/zip')
    res.setHeader('Content-Disposition', 'attachment; filename="avalon-feedback.zip"')
    res.end(stdout)
    return
  }
  if (path === '/version' && req.method === 'GET') {
    await authorize(req)
    res.end(JSON.stringify({
      version: version(project),
    }))
    return
  }
  if (path !== '/save' || req.method !== 'POST')
    throw new Rejection(404)
  if (req.headers.origin !== origin)
    throw new Rejection(403)
  await authorize(req)
  const input = await body(req, limit)
  res.end(JSON.stringify(await save(input, version(project))))
}

export function feedback(): Plugin {
  return {
    name: 'avalon-feedback',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/design/feedback.html', (_req, res, next) => {
        res.setHeader('X-Frame-Options', 'DENY')
        res.setHeader('Cache-Control', 'no-store')
        next()
      })
      server.middlewares.use('/__feedback', (req, res) => {
        serve(req, res, server.config.root).catch((error) => {
          res.statusCode = error instanceof Rejection
            ? error.status
            : 503
          res.end(JSON.stringify({ error: res.statusCode }))
        })
      })
    },
  }
}
