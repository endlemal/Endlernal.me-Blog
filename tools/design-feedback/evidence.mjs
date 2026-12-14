import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { runnerImport } from 'vite'

async function main() {
  const { module: { folder, reviews, updateReview } } = await runnerImport('./tools/design-feedback/review.ts')
  const storage = join(homedir(), '.local/share/my-blog/design-feedback')
  const [id, from, to, file, note, before, after] = process.argv.slice(2)
  if (!id || ![from, to].every(rev => /^[0-9a-f]{8,40}$/.test(rev))
    || !/^(?:src|pages)\/[\w./-]+\.(?:vue|css|ts|md)$/.test(file) || file.includes('..')
    || !note?.trim() || note.length > 600 || !!before !== !!after) {
    throw new Error('用法 pnpm feedback:evidence AV-编号 起始提交ID 结束提交ID 文件路径 验证说明 [调整前.png 调整后.png]')
  }

  const dir = folder(storage, id)
  const record = JSON.parse(await readFile(join(dir, 'feedback.json'), 'utf8'))
  const { status, events } = await reviews(dir)
  if (record.id !== id || !['pending', 'implemented'].includes(status))
    throw new Error('请先确认反馈编号和处理状态。')
  const diff = execFileSync('jj', [
    '--ignore-working-copy',
    '--color=never',
    'diff',
    '--git',
    '--from',
    from,
    '--to',
    to,
    '--',
    file,
  ], { encoding: 'utf8', maxBuffer: 128 * 1024 })
  if (!diff.trim())
    throw new Error('所选版本之间没有该文件的改动。')

  const tmp = await mkdtemp(join(dir, '.evidence-'))
  try {
    let pair = null
    if (before) {
      for (const [side, source] of [
        ['before', before],
        ['after', after],
      ]) {
        const png = await readFile(source)
        if (png.length > 8 * 1024 * 1024 || png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
          throw new Error('请提供不超过 8 MB 的 PNG。')
        const width = png.readUInt32BE(16)
        const height = png.readUInt32BE(20)
        if (!width || !height || width * height > 12000000 || (pair && (width !== pair.width || height !== pair.height)))
          throw new Error('请使用相同尺寸且不超过 1200 万像素的对照图。')
        pair = { width, height }
        await writeFile(join(tmp, `${side}.png`), png, { mode: 0o600 })
      }
    }
    await writeFile(join(tmp, 'change.json'), JSON.stringify({ from, to, file, diff, pair, note }), { mode: 0o600 })
    await rename(tmp, join(dir, 'implementation'))
  }
  finally { await rm(tmp, { recursive: true, force: true }) }

  if (status === 'pending')
    await updateReview(storage, id, { revision: events.length, status: 'implemented', note: '已关联 Jujutsu 代码差异和验证说明。' })
  process.stdout.write(`${[id, file, from, '→', to].join(' ')}\n`)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
