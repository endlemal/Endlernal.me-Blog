import { randomUUID } from 'node:crypto'
import { link, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export class Rejection extends Error {
  readonly status: number
  constructor(status: number) {
    super(String(status))
    this.status = status
  }
}

export const validId = /^AV-[A-F0-9]{12}$/
const transitions = {
  pending: ['implemented', 'withdrawn'],
  implemented: ['accepted', 'pending'],
  accepted: ['pending'],
  withdrawn: ['pending'],
}

type Status = keyof typeof transitions
interface Event {
  status: Status
  at: string
  note: string
}

export function folder(directory: string, id: string) {
  if (!validId.test(id))
    throw new Rejection(404)
  return join(directory, id)
}

export async function jsonFile(file: string) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      return null
    throw error
  }
}

// Publish complete, immutable events. Two clients cannot claim the same revision.
export async function reviews(dir: string) {
  const events: Event[] = []
  while (true) {
    const event = await jsonFile(join(dir, `review-${events.length + 1}.json`))
    if (!event)
      break
    events.push(event)
  }
  return { events, status: events.at(-1)?.status ?? 'pending' }
}

export async function updateReview(directory: string, id: string, input: unknown) {
  const dir = folder(directory, id)
  if (!(await jsonFile(join(dir, 'feedback.json'))))
    throw new Rejection(404)
  const { revision, status, note } = (input ?? {}) as Partial<Event> & { revision?: number }
  if (!Number.isSafeInteger(revision) || typeof note !== 'string' || note.length > 600 || note.includes('\0'))
    throw new Rejection(400)
  const current = await reviews(dir)
  if (revision !== current.events.length)
    throw new Rejection(409)
  if (!status || !transitions[current.status].includes(status))
    throw new Rejection(400)
  const event = {
    at: new Date().toISOString(),
    status,
    note: note.trim(),
  }
  const tmp = join(dir, `.review-${randomUUID()}`)
  await writeFile(tmp, JSON.stringify(event), { mode: 0o600, flag: 'wx' })
  try {
    await link(tmp, join(dir, `review-${revision + 1}.json`))
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new Rejection(409)
    throw error
  }
  finally {
    await unlink(tmp)
  }
  return {
    status,
    events: [...current.events, event],
  }
}
