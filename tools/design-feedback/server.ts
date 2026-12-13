import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { get, STATUS_CODES } from 'node:http'
import { isIP } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const origin = 'chrome-extension://mggkinhjlfnodoeebajfhdnhbgkiflkd'
const storage = join(homedir(), '.local/share/my-blog/design-feedback')
const root = join(import.meta.dirname, 'extension')
const limit = 1600 * 1024
const digest = (s: string) => createHash('sha256').update(s).digest('hex')

class Rejection extends Error {
  readonly status: number

  constructor(status: number) {
    super(STATUS_CODES[status])
    this.status = status
  }
}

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

async function serve(req: IncomingMessage, res: ServerResponse, project: string) {
  const path = req.url?.split('?')[0]
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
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
  if (req.headers['content-type'] !== 'application/json')
    throw new Rejection(415)
  await authorize(req)
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit)
      throw new Rejection(413)
    chunks.push(chunk)
  }
  let input: unknown
  try {
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }
  catch { throw new Rejection(400) }
  res.end(JSON.stringify(await save(input, version(project))))
}

export function feedback(): Plugin {
  return {
    name: 'avalon-feedback',
    apply: 'serve',
    configureServer(server) {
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
