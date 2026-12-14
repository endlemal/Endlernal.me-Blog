import type { Song } from '../../data/music'
import { ref, shallowRef } from 'vue'
import { queue } from '../../data/music'

/** The song in the floating player, or null while the player is put away. */
export const current = shallowRef<Song | null>(null)
/** Counts requests, so asking for the song that is already loaded starts it again. */
export const asked = ref(0)
/** True while the player is audibly playing. */
export const sounding = ref(false)
/** Songs whose stream failed in this visit, such as an outer link NetEase does not serve abroad. */
export const refused = ref<number[]>([])
/** The link that last opened the player. Focus returns to it when the player closes. */
export const opener = shallowRef<HTMLElement | null>(null)

/** Audio available for continuous playback. YouTube videos are opened individually. */
export function playable(song: Song) {
  return Boolean(song.audio) && !refused.value.includes(song.id)
}

export function listen(song: Song) {
  current.value = queue.find(entry => entry.id === song.id) ?? song
  asked.value++
}

/** Starts with the first song the site can play itself. */
export function listenAll() {
  listen(queue.find(playable) ?? queue[0])
}

/** Click handler for a link to a song: play it here, unless the visitor asked for a new tab. */
export function tune(event: MouseEvent, song?: Song) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return
  event.preventDefault()
  opener.value = event.currentTarget instanceof HTMLElement
    ? event.currentTarget
    : null
  if (song)
    listen(song)
  else
    listenAll()
}
