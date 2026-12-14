// Refreshes the listening room from the NetEase Cloud Music account.
//
//   node tools/music-sync.mjs --netease <dir> [--dry-run] [--refresh-covers]
//
// <dir> (or $NETEASE_DIR) is a folder outside this repository that holds
// node_modules/NeteaseCloudMusicApi and the saved login in cookie.json. The login is
// only read into memory. What to show is chosen in tools/music-sync.config.json.
// Output: src/data/music.json, src/assets/music/covers/ and src/assets/music/avatar.webp.
import { Buffer } from 'node:buffer'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, join, resolve } from 'node:path'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const root = fileURLToPath(new URL('..', import.meta.url))
const snapshot = join(root, 'src/data/music.json')
const coverDir = join(root, 'src/assets/music/covers')
const avatar = join(root, 'src/assets/music/avatar.webp')
const audioDir = join(root, 'public/audio/music')
const audioTypes = ['mp3', 'm4a', 'ogg', 'flac']
const numerals = '零壹贰叁肆伍陆柒捌玖拾'
const agent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

// A failure this script explains in its own words. Any other error is reported by name only:
// a message from the API client or from a JSON parser can quote the login.
class Problem extends Error {}

function option(name) {
  const index = process.argv.indexOf(`--${name}`)
  return index < 0
    ? undefined
    : process.argv[index + 1]
}

// NetEase text carries no-break and other odd spaces; keep plain ones.
function tidy(text) {
  return text.replace(/[\u00A0\u1680\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ').trim()
}

// NetEase can answer 200 with a field missing. Each value the page relies on passes through here.
function text(value, what) {
  const words = typeof value === 'string'
    ? tidy(value)
    : ''
  if (!words)
    throw new Problem(`NetEase sent no ${what}. Nothing was written.`)
  return words
}

function number(value, what) {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new Problem(`NetEase sent no ${what}. Nothing was written.`)
  return value
}

function list(value, what) {
  if (!Array.isArray(value))
    throw new Problem(`NetEase sent no ${what}. Nothing was written.`)
  return value
}

function filled(value, what) {
  if (!list(value, what).length)
    throw new Problem(`NetEase sent no ${what}. Nothing was written.`)
  return value
}

// Calendar parts in the account's own time zone.
function shanghai(time) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(time))
  const part = type => parts.find(entry => entry.type === type).value
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
  }
}

function read(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  }
  catch {
    return undefined
  }
}

async function main() {
  const dry = process.argv.includes('--dry-run')
  const refresh = process.argv.includes('--refresh-covers')
  const netease = option('netease') ?? process.env.NETEASE_DIR
  if (!netease)
    throw new Problem('Pass --netease <dir> or set NETEASE_DIR: the folder with NeteaseCloudMusicApi and cookie.json.')
  const config = read(join(root, 'tools/music-sync.config.json'))
  if (!config)
    throw new Problem('tools/music-sync.config.json is missing or is not valid JSON.')
  const cookie = read(join(resolve(netease), 'cookie.json'))?.cookie
  if (typeof cookie !== 'string' || !cookie)
    throw new Problem('No saved login could be read from cookie.json in the NetEase folder.')
  let api
  try {
    api = createRequire(join(resolve(netease), 'package.json'))('NeteaseCloudMusicApi')
  }
  catch {
    throw new Problem('NeteaseCloudMusicApi is not installed in the NetEase folder.')
  }

  async function call(name, params = {}) {
    let body
    try {
      body = (await api[name]({
        cookie,
        timestamp: Date.now(),
        ...params,
      })).body
    }
    catch (error) {
      body = error?.body
    }
    if (typeof body !== 'object' || body === null)
      throw new Problem(`${name} got no answer from NetEase. Nothing was written.`)
    if (body.code !== 200) {
      const code = Number.isInteger(body.code)
        ? body.code
        : 'unknown'
      const hint = body.code === 301
        ? ': the saved login has expired, sign in again'
        : ''
      throw new Problem(`${name} answered with code ${code}${hint}. Nothing was written.`)
    }
    return body
  }

  const uid = (await call('user_account')).account?.id
  if (!Number.isInteger(uid))
    throw new Problem('The saved login has expired, sign in again.')
  const detail = await call('user_detail', { uid })
  const profile = detail.profile ?? {}
  const vip = (await call('vip_info_v2')).data?.redVipLevel
  const duration = number((await call('listen_data_total')).data?.totalDuration, 'listening time')
  const lists = list((await call('user_playlist', { uid, limit: 100 })).playlist, 'playlists')
  const liked = lists.find(entry => entry.specialType === 5 && entry.userId === uid)
  if (!liked)
    throw new Problem('The account has no list of liked songs. Nothing was written.')
  const counts = list((await call('user_record', { uid, type: 0 })).allData, 'play counts')
  const plays = new Map()
  for (const entry of counts) {
    if (!Number.isInteger(entry?.song?.id) || !Number.isInteger(entry.playCount) || entry.playCount < 0)
      throw new Problem('NetEase sent a play count that cannot be read. Nothing was written.')
    plays.set(entry.song.id, entry.playCount)
  }
  const recent = Number((await call('record_recent_song', { limit: 1 })).data?.list?.[0]?.resourceId)
  if (!Number.isInteger(recent))
    throw new Problem('NetEase sent no recently played song. Nothing was written.')

  const loved = list((await call('playlist_detail', { id: liked.id })).playlist?.trackIds, 'liked songs')
    .sort((a, b) => b.at - a.at)
    .slice(0, config.recentlyLoved)

  // Notes are public posts that carry both words and a song.
  const events = []
  const seen = new Set()
  const cursors = new Set()
  for (let last = -1, pages = 1; ; pages++) {
    const page = await call('user_event', { uid, limit: 100, lasttime: last })
    for (const event of list(page.events, 'posts')) {
      if (seen.has(number(event.id, 'number for a post')))
        continue
      seen.add(event.id)
      events.push({
        ...event,
        content: parse(event.json),
      })
    }
    if (typeof page.more !== 'boolean')
      throw new Problem('NetEase did not say whether there are more posts. Nothing was written.')
    if (!page.more)
      break
    // The next page starts where this one ended. An empty page that promises more, or a place
    // already visited, means the list is broken: stopping here would publish a shortened one.
    const next = number(page.lasttime, 'place to continue the posts from')
    if (!page.events.length || cursors.has(next) || pages === 50)
      throw new Problem('The list of posts from NetEase does not come to an end. Nothing was written.')
    cursors.add(next)
    last = next
  }
  const posts = events
    .filter(event => event.privacySetting === 0 && Number.isInteger(event.content.song?.id) && typeof event.content.msg === 'string' && tidy(event.content.msg))
    .slice(0, config.notes)

  const playlists = config.playlists.map((id) => {
    const entry = lists.find(candidate => candidate.id === id)
    if (!entry)
      throw new Problem(`Playlist ${id} from the config is not on the account.`)
    return {
      id,
      title: entry.specialType === 5
        ? '我喜欢的音乐'
        : text(entry.name, `name for playlist ${id}`),
      count: number(entry.trackCount, `song count for playlist ${id}`),
      picture: entry.coverImgUrl,
    }
  })

  const ids = [
    ...new Set([
      recent,
      ...loved.map(track => track.id),
      ...posts.map(post => post.content.song.id),
      ...config.shelves.flatMap(shelf => shelf.songs),
    ]),
  ]
  const details = list((await call('song_detail', {
    ids: ids.join(','),
  })).songs, 'song details')
  // Picture name to address. The file name in the address changes when the picture does.
  const addresses = new Map([
    ['avatar', profile.avatarUrl],
  ])
  for (const entry of playlists)
    addresses.set(`playlist-${entry.id}`, entry.picture)
  const songs = {}
  for (const id of ids) {
    const song = details.find(entry => entry.id === id)
    if (!song)
      throw new Problem(`Song ${id} is not available on NetEase any more. Remove it from the config.`)
    addresses.set(`song-${id}`, song.al?.picUrl)
    const artists = filled(song.ar, `artists for song ${id}`).map(artist => text(artist?.name, `artist for song ${id}`))
    songs[id] = {
      title: config.titles?.[id] ?? text(song.name, `title for song ${id}`),
      artist: [
        ...new Set(artists),
      ].join(' / '),
      audio: await source(id),
    }
  }
  const pictures = {}
  for (const [name, address] of addresses) {
    const file = URL.parse(text(address, `picture for ${name}`))?.pathname
    if (!file)
      throw new Problem(`NetEase sent no picture for ${name}. Nothing was written.`)
    pictures[name] = basename(file)
  }

  const today = shanghai(Date.now())
  const data = {
    updated: `${today.year}.${today.month}.${today.day}`,
    account: {
      name: text(profile.nickname, 'nickname'),
      signature: typeof profile.signature === 'string'
        ? tidy(profile.signature)
        : '',
      gender: ['', '♂', '♀'][profile.gender] ?? '',
      badges: config.profile?.badges ?? '',
      status: config.profile?.status ?? '',
      mood: config.profile?.mood ?? '',
      vip: Number.isInteger(vip) && vip > 0
        ? `VIP · ${numerals[vip] ?? vip}`
        : '',
      home: `https://music.163.com/#/user/home?id=${uid}`,
      follows: number(profile.follows, 'following count'),
      followers: number(profile.followeds, 'follower count'),
      level: number(detail.level, 'level'),
      hours: Math.floor(duration / 3600),
      years: Math.floor((Date.now() - number(detail.createTime, 'sign-up date')) / (365.2425 * 86400e3)),
      noteCount: number(profile.eventCount, 'post count'),
      songCount: events.filter(event => event.content.song).length,
    },
    playlists: playlists.map(({ id, title, count }) => ({ id, title, count })),
    recentlyLoved: loved.map((track) => {
      const { month, day } = shanghai(number(track.at, 'date for a liked song'))
      return { id: track.id, date: `${Number(month)}.${day}` }
    }),
    notes: posts.map((post) => {
      const { year, month, day } = shanghai(number(post.eventTime, 'date for a note'))
      const likes = post.info?.likedCount
      return {
        date: `${Number(month)}月${Number(day)}日`,
        datetime: `${year}-${month}-${day}`,
        text: tidy(post.content.msg),
        song: post.content.song.id,
        likes: Number.isInteger(likes)
          ? likes
          : 0,
      }
    }),
    nowPlaying: recent,
    shelves: config.shelves.map(shelf => ({
      kind: shelf.kind,
      heading: shelf.heading,
      title: shelf.title,
      note: `${shelf.label} · ${String(shelf.songs.length).padStart(2, '0')}`,
      records: shelf.songs.map(id => ({
        id,
        plays: Number.isInteger(plays.get(id))
          ? plays.get(id)
          : null,
      })),
    })),
    songs,
    pictures,
  }

  // Everything is downloaded and checked in a scratch folder before the first file is replaced.
  const scratch = mkdtempSync(join(root, 'node_modules/.music-sync-'))
  let keep = false
  try {
    const before = read(snapshot)
    const writes = []
    for (const [name, address] of addresses) {
      const to = name === 'avatar'
        ? avatar
        : join(coverDir, `${name}.webp`)
      if (refresh || before?.pictures?.[name] !== pictures[name] || !existsSync(to)) {
        const from = join(scratch, `${name}.webp`)
        const size = name === 'avatar'
          ? 240
          : 300
        writeFileSync(from, await picture(address, size))
        writes.push({ from, to })
      }
    }
    const stale = existsSync(coverDir)
      ? readdirSync(coverDir).filter(file => file.endsWith('.webp') && !addresses.has(file.slice(0, -5)))
      : []
    const playable = Object.values(songs).filter(song => song.audio).length
    process.stdout.write(`${ids.length} songs, ${playable} playable on the site, ${writes.length} pictures to write, ${stale.length} unused covers\n`)
    if (dry) {
      process.stdout.write('Dry run: nothing was written.\n')
      return
    }
    // Polling should not trigger a page update if the snapshot and artwork are unchanged.
    if (!writes.length && !stale.length && isDeepStrictEqual(before, data)) {
      process.stdout.write('No changes.\n')
      return
    }
    writeFileSync(join(scratch, 'music.json'), `${JSON.stringify(data, null, 2)}\n`)
    writes.push({
      from: join(scratch, 'music.json'),
      to: snapshot,
    })
    mkdirSync(coverDir, { recursive: true })
    keep = !commit(writes, scratch)
    if (keep)
      return
    process.stdout.write(`Wrote src/data/music.json, updated ${data.updated}.\n`)

    // The new snapshot no longer names these, so a cover left behind does no harm.
    const kept = stale.filter(file => !remove(join(coverDir, file)))
    if (kept.length)
      process.stdout.write(`Could not remove unused covers, delete them by hand: ${kept.join(', ')}\n`)
  }
  finally {
    // The backups in it are the only copies left when files could not be put back.
    if (!keep)
      rmSync(scratch, { recursive: true, force: true })
  }
}

// What a post holds. A post that cannot be read stops the run: skipping it would drop a note
// from the page, and with it the covers only that note uses.
function parse(json) {
  let content
  try {
    content = JSON.parse(json)
  }
  catch {}
  if (typeof content !== 'object' || content === null || Array.isArray(content))
    throw new Problem('NetEase sent a post that cannot be read. Nothing was written.')
  return content
}

function remove(file) {
  try {
    rmSync(file)
    return true
  }
  catch {
    return false
  }
}

// Replaces each target with its new file. If one step fails, the earlier ones are undone.
// Returns false when undoing failed too: the caller then keeps the scratch folder and its backups.
function commit(writes, scratch) {
  const done = []
  try {
    for (const [index, { from, to }] of writes.entries()) {
      const backup = existsSync(to)
        ? join(scratch, `backup-${index}`)
        : undefined
      if (backup)
        copyFileSync(to, backup)
      renameSync(from, to)
      done.push({ to, backup })
    }
    return true
  }
  catch (error) {
    const lost = done.reverse().filter(({ to, backup }) => {
      try {
        if (backup)
          renameSync(backup, to)
        else
          rmSync(to)
        return false
      }
      catch {
        return true
      }
    })
    const code = typeof error?.code === 'string'
      ? error.code
      : 'unknown error'
    if (!lost.length)
      throw new Problem(`Writing failed (${code}). Every file was put back as it was.`)
    process.exitCode = 1
    process.stderr.write(`Writing failed (${code}) and these files could not be put back. Do it by hand:\n`)
    for (const { to, backup } of lost) {
      process.stderr.write(backup
        ? `  copy ${backup} over ${to}\n`
        : `  delete ${to}\n`)
    }
    return false
  }
}

// Where the site can play a song from: a file placed in public/audio/music/<id>.<type>,
// else NetEase's outer link when it serves the song to visitors without a login.
async function source(id) {
  const type = audioTypes.find(extension => existsSync(join(audioDir, `${id}.${extension}`)))
  if (type)
    return `/audio/music/${id}.${type}`
  const outer = `https://music.163.com/song/media/outer/url?id=${id}.mp3`
  let status = 'no answer'
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(outer, {
        redirect: 'manual',
        headers: { 'User-Agent': agent },
        signal: AbortSignal.timeout(15000),
      })
      status = `HTTP ${response.status}`
      const target = URL.parse(response.headers.get('location') ?? '', outer)
      if ([301, 302, 303, 307, 308].includes(response.status) && ['http:', 'https:'].includes(target?.protocol)) {
        if (target.hostname.endsWith('.music.126.net'))
          return outer
        if (target.hostname === 'music.163.com' && target.pathname === '/404')
          return null
      }
    }
    catch {}
    await sleep(1500 * attempt)
  }
  // A rate limit or an outage must not be recorded as a song that cannot be played.
  throw new Problem(`NetEase did not say whether song ${id} can be played by outer link (${status}). Nothing was written, try again later.`)
}

async function picture(address, size) {
  let image
  try {
    const response = await fetch(`${address.replace(/^http:/, 'https:')}?imageView&thumbnail=${size}y${size}&type=webp&quality=82`, {
      signal: AbortSignal.timeout(30000),
    })
    if (!response.ok)
      throw new Problem(`A picture request failed with HTTP ${response.status}. Nothing was written.`)
    image = Buffer.from(await response.arrayBuffer())
  }
  catch (error) {
    if (error instanceof Problem)
      throw error
    throw new Problem('A picture could not be downloaded. Nothing was written.')
  }
  if (!webp(image))
    throw new Problem('A picture did not come back as a complete WebP file. Nothing was written.')
  return image
}

// A whole WebP file: the RIFF header states the length, and the chunks after it, each stating
// its own length, end exactly where the file does. One of them must hold a still picture.
function webp(image) {
  const tag = at => image.subarray(at, at + 4).toString('latin1')
  if (image.length < 20 || tag(0) !== 'RIFF' || tag(8) !== 'WEBP' || image.readUInt32LE(4) + 8 !== image.length)
    return false
  let pixels = false
  let at = 12
  while (at + 8 <= image.length) {
    const size = image.readUInt32LE(at + 4)
    // The start of the picture data itself: a lossy frame has a start code, a lossless one a signature byte.
    const lossy = tag(at) === 'VP8 ' && size >= 10 && image.subarray(at + 11, at + 14).equals(Buffer.from([0x9D, 0x01, 0x2A]))
    const lossless = tag(at) === 'VP8L' && size >= 5 && image[at + 8] === 0x2F
    pixels ||= lossy || lossless
    at += 8 + size + size % 2
  }
  return pixels && at === image.length
}

main().catch((error) => {
  if (error instanceof Problem) {
    process.stderr.write(`${error.message}\n`)
  }
  else {
    // Frames only: the first line of a stack repeats the message.
    const frames = String(error?.stack).split('\n').slice(1).join('\n')
    const line = /music-sync\.mjs:(\d+)/.exec(frames)?.[1]
    const where = line
      ? ` at line ${line}`
      : ''
    const name = error instanceof Error
      ? error.name
      : 'failure'
    // A system error code such as ENOSPC is safe to show.
    const code = /^E[A-Z]+$/.test(error?.code)
      ? ` (${error.code})`
      : ''
    process.stderr.write(`Unexpected ${name}${code}${where}. Its message is withheld because it could quote the saved login.\n`)
  }
  process.exitCode = 1
})
