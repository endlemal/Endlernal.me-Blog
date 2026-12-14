import { readdir, readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { runnerImport } from 'vite'

const review = runnerImport('./tools/design-feedback/review.ts')
const dir = join(homedir(), '.local/share/my-blog/design-feedback')
const valid = /^AV-[A-F0-9]{12}$/
const id = process.argv[2]?.toUpperCase()

async function read(name) {
  const { request, checksum, ...entry } = JSON.parse(await readFile(join(dir, name, 'feedback.json'), 'utf8'))
  if (entry.attachment)
    entry.attachment = join(dir, name, 'detail.png')
  const { reviews } = (await review).module
  return {
    ...entry,
    ...await reviews(join(dir, name)),
  }
}
async function recent() {
  const list = []
  for (const name of await readdir(dir)) {
    if (valid.test(name)) {
      const { savedAt, scope, meta, status } = await read(name)
      list.push({
        id: name,
        savedAt,
        status,
        path: meta.path,
        scope,
      })
    }
  }
  return list.sort((a, b) => b.savedAt.localeCompare(a.savedAt)).slice(0, 10)
}

async function main() {
  if (id && !valid.test(id)) {
    process.stderr.write('用法 pnpm feedback [AV-编号]\n')
    process.exitCode = 1
  }
  else {
    try {
      const result = id
        ? await read(id)
        : await recent()
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    }
    catch (e) {
      if (e.code !== 'ENOENT')
        throw e
      process.stderr.write('未找到反馈记录。\n')
      process.exitCode = 1
    }
  }
}

main()
