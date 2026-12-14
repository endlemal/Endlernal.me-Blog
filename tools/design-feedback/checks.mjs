import { deepEqual, equal, match, rejects, throws } from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { runnerImport } from 'vite'
import { changes, diff } from './extension/sample.js'

const server = runnerImport('./tools/design-feedback/server.ts')

const rule = {
  kind: 'rule',
  property: 'font-size',
  source: 'blog.css · .nav-section',
  labels: ['Avalon'],
}
const entry = {
  request: '1'.repeat(32),
  version: 'a'.repeat(16),
  meta: {
    target: 'nav',
    path: '/avalon',
    width: 1440,
    height: 862,
    theme: 'light',
  },
  scope: '仅供讨论',
  note: '试调',
  changes: [
    {
      ...rule,
      before: '12px',
      after: '14px',
      history: [
        { ms: 850, value: '14px' },
      ],
    },
  ],
}

test('retain additions, removals and resolved values as distinct changes', () => {
  const initial = {
    rule: { ...rule, value: '12px' },
  }
  const current = {
    mobile: { ...rule, value: '11px' },
    computed: { ...rule, kind: 'computed', value: '14px' },
  }
  deepEqual(diff(initial, current).map(r => [r.key, r.before, r.after]), [
    ['rule', '12px', null],
    ['mobile', null, '11px'],
    ['computed', null, '14px'],
  ])
  deepEqual(diff(initial, initial), [])
})

test('reject malformed input and drop unrelated fields', async () => {
  const { validate } = (await server).module
  for (const patch of [
    { request: '../invalid' },
    {
      meta: { ...entry.meta, path: '/avalon?private' },
    },
    { changes: [] },
    {
      note: 'x'.repeat(1201),
    },
  ]) {
    throws(() => validate({
      ...entry,
      ...patch,
    }), { status: 400 })
  }
  equal(validate({ ...entry, ignored: true }).ignored, undefined)
})

test('concurrent retries, stale sources and private storage', async (t) => {
  const { save } = (await server).module
  const dir = await mkdtemp(join(tmpdir(), 'avalon-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await rejects(save(entry, 'stale', dir), { status: 412 })
  await rejects(save({ ...entry, image: 'bad' }, entry.version, dir), { status: 400 })
  deepEqual(await readdir(dir), [])
  const withImage = { ...entry, image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' }
  const [{ id }, retry] = await Promise.all([
    save(withImage, entry.version, dir),
    save(withImage, entry.version, dir),
  ])
  match(id, /^AV-[A-F0-9]{12}$/)
  equal(retry.id, id)
  equal((await save(withImage, 'stale', dir)).id, id)
  await rejects(save({ ...withImage, note: 'other' }, entry.version, dir), { status: 409 })
  deepEqual(await readdir(dir), [id])
  equal((await stat(join(dir, id))).mode & 0o777, 0o700)
  const data = JSON.parse(await readFile(join(dir, id, 'feedback.json'), 'utf8'))
  equal(data.attachment, 'detail.png')
  equal((await stat(join(dir, id, 'detail.png'))).mode & 0o777, 0o600)
  deepEqual(data.changes, entry.changes)
})

test('whole page groups a shared declaration and keeps derived changes separate', async () => {
  const { validate } = (await server).module
  function snapshot(size, labels, computed) {
    return {
      props: ['font-size'],
      values: {
        style: { ...rule, labels, value: size },
      },
      computed,
    }
  }
  const initial = snapshot('12px', ['a'], {
    a: {
      label: 'a',
      values: ['12px'],
    },
    b: {
      label: 'b',
      values: ['12px'],
    },
  })
  const edited = snapshot('14px', ['a', 'b'], {
    a: {
      label: 'a',
      values: ['14px'],
    },
    b: {
      label: 'b',
      values: ['14px'],
    },
    c: {
      label: 'c',
      values: ['14px'],
    },
  })
  const rows = changes(initial, edited)
  deepEqual(rows.map(r => r.kind), ['rule', 'computed', 'computed'])
  const result = validate({
    ...entry,
    scope: '按所选规则',
    meta: { ...entry.meta, target: 'page' },
    changes: rows.map(row => ({ ...row, history: [] })),
  })
  equal(result.changes.length, 3)
  equal(result.meta.target, 'page')
  // A new match (e.g. :hover) does not imply an edit to the declaration.
  deepEqual(changes(initial, snapshot('12px', [], initial.computed)), [])
  deepEqual(changes(snapshot('12px', [], {}), snapshot('14px', [], {})), [])
  deepEqual(changes(initial, initial), [])
})

test('management requires explicit panel requests and same-origin writes', async () => {
  const { checkPanel } = (await server).module
  const headers = { 'x-avalon-panel': '1' }
  checkPanel({ method: 'GET', headers })
  checkPanel({
    method: 'POST',
    headers: { ...headers, origin: 'http://oracle:3166' },
  })
  throws(() => checkPanel({ method: 'POST', headers }), { status: 403 })
  throws(() => checkPanel({ method: 'GET', headers: {} }), { status: 403 })
  throws(() => checkPanel({
    method: 'GET',
    headers: { ...headers, origin: 'https://example.org' },
  }), { status: 403 })
})

test('review an existing record without altering the original or losing concurrent decisions', async (t) => {
  const { getRecord, listRecords, save } = (await server).module
  const { updateReview } = (await runnerImport('./tools/design-feedback/review.ts')).module
  const dir = await mkdtemp(join(tmpdir(), 'review-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  deepEqual((await listRecords(dir)).rows, [])
  const { id } = await save(entry, entry.version, dir)
  const file = join(dir, id, 'feedback.json')
  const initial = await readFile(file, 'utf8')
  const item = await getRecord(dir, id)
  equal(item.status, 'pending')
  equal(item.request, undefined)
  equal(item.checksum, undefined)
  await rejects(getRecord(dir, '../outside'), { status: 404 })
  await rejects(updateReview(dir, id, { revision: 0, status: 'accepted', note: '' }), { status: 400 })
  const write = (revision, status, note = '') => updateReview(dir, id, { revision, status, note })
  const competing = await Promise.allSettled([
    write(0, 'withdrawn'),
    write(0, 'withdrawn'),
  ])
  equal(competing.filter(r => r.status === 'fulfilled').length, 1)
  equal(competing.find(r => r.status === 'rejected').reason.status, 409)
  await write(1, 'pending')
  await write(2, 'implemented')
  await write(3, 'accepted', '验收意见')
  equal((await listRecords(dir)).rows[0].status, 'accepted')
  await write(4, 'pending')
  const updated = await getRecord(dir, id)
  equal(updated.events.length, 5)
  equal(updated.events[3].note, '验收意见')
  equal(updated.status, 'pending')
  equal(await readFile(file, 'utf8'), initial)
  equal((await stat(join(dir, id, 'review-1.json'))).mode & 0o777, 0o600)
})
