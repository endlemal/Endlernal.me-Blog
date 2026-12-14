// The listening room's data. src/data/music.json is a snapshot of the NetEase Cloud Music
// account written by tools/music-sync.mjs; edit tools/music-sync.config.json, not the snapshot.
interface Snapshot {
  updated: string
  account: {
    name: string
    signature: string
    gender: string
    badges: string
    status: string
    mood: string
    vip: string
    home: string
    follows: number
    followers: number
    level: number
    hours: number
    years: number
    noteCount: number
    songCount: number
  }
  playlists: { id: number, title: string, count: number }[]
  recentlyLoved: { id: number, date: string }[]
  notes: { date: string, datetime: string, text: string, song: number, likes: number }[]
  nowPlaying: number
  shelves: { kind: string, heading: string, title: string, note: string, records: { id: number, plays: number | null }[] }[]
  songs: Record<string, { title: string, artist: string, audio: string | null }>
  /** Which NetEase picture each cover file was made from. Only the sync script reads this. */
  pictures: Record<string, string>
}

export interface Song {
  id: number
  title: string
  artist: string
  cover: string
  /** The song's page on NetEase Cloud Music. */
  href: string
  /** Where the site's own player can play it from, if anywhere. */
  audio: string | null
  /** A manually matched video, separate from the audio queue and the generated snapshot. */
  video?: { id: string, version: string }
}

// NetEase song ID → YouTube upload. Keep covers and alternate cuts labelled.
const videos: Record<number, Song['video']> = {
  287398: { id: 'GDsyUtdS1YM', version: '官方 MV' }, // 孙燕姿 · 我不难过
  1212320: { id: 'Lndp_X-nar4', version: '歌手发布' }, // Cam Kelley · Sketch Plane
  28878559: { id: 'S_qrOHsDsQ4', version: '官方 MV' }, // Manafest · Edge of My Life
  446512853: { id: '1qlndQwwVws', version: '发行音轨' }, // suhmeduh · Phone Kisses
  1496089152: { id: 'Rbgw_rduQpM', version: '原声音轨' }, // Rosa Walton · I Really Want to Stay at Your House
  1835122771: { id: 'vZ7NsE_-zx4', version: '碎花翻唱' }, // One Last Kiss
  1910623420: { id: 'WPl10ZrhCtk', version: '动画特别版' }, // ヒグチアイ · 悪魔の子
  1913450245: { id: 'cH4E_t3m3xM', version: '官方 MV' }, // Selena Gomez / Marshmello · Wolves
  1972360266: { id: 'NoUou0V7G_8', version: '混音版' }, // 安藤裕子 · 衝撃 KOHTA YAMAMOTO Remix
}

const [snapshot] = Object.values(import.meta.glob<Snapshot>('./music.json', { eager: true, import: 'default' }))
const covers = import.meta.glob<string>('../assets/music/covers/*.webp', { eager: true, import: 'default' })
const cover = (name: string) => covers[`../assets/music/covers/${name}.webp`]
const count = (value: number) => value.toLocaleString('en-US')

function song(id: number): Song {
  return {
    id,
    ...snapshot.songs[id],
    cover: cover(`song-${id}`),
    href: `https://music.163.com/#/song?id=${id}`,
    video: videos[id],
  }
}

const { gender, badges, status, follows, followers, level, hours, years, ...profile } = snapshot.account

export const account = {
  ...profile,
  details: [gender, badges, status].filter(Boolean),
  stats: [
    {
      value: count(follows),
      label: '关注',
    },
    {
      value: count(followers),
      label: '粉丝',
    },
    { value: `Lv.${level}`, label: '等级' },
    {
      value: count(hours),
      label: '小时',
    },
    {
      value: count(years),
      label: '年村龄',
    },
  ],
  updated: snapshot.updated,
}

export const playlists = snapshot.playlists.map(list => ({
  title: list.title,
  count: count(list.count),
  cover: cover(`playlist-${list.id}`),
  href: `https://music.163.com/#/playlist?id=${list.id}`,
}))

export const recentlyLoved = snapshot.recentlyLoved.map(track => ({
  ...song(track.id),
  date: track.date,
}))

export const notes = snapshot.notes.map(note => ({
  ...note,
  song: song(note.song),
}))

export const nowPlaying = song(snapshot.nowPlaying)

export const shelves = snapshot.shelves.map(shelf => ({
  ...shelf,
  records: shelf.records.map(record => ({
    ...song(record.id),
    plays: record.plays,
  })),
}))

/** Every song on the page once, in reading order. This is the player's queue. */
export const queue: Song[] = [
  ...new Set([
    snapshot.nowPlaying,
    ...snapshot.recentlyLoved.map(track => track.id),
    ...snapshot.notes.map(note => note.song),
    ...snapshot.shelves.flatMap(shelf => shelf.records.map(record => record.id)),
  ]),
].map(song)
