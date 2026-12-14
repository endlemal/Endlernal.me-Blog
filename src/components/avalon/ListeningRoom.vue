<script setup lang="ts">
import { useEventListener, useMediaQuery } from '@vueuse/core'
import { onBeforeUnmount, onMounted } from 'vue'
import { account, playlists, recentlyLoved } from '../../data/music'
import { current, tune } from './player'

// The screens snap into place with CSS (see avalon.css). A finger scrolls as usual and the snap
// finishes the move. A trackpad does the same, with a lighter push needed to turn the page.
// A mouse wheel moves in notches, and the snap alone would ask it for half a screen, so here
// one notch turns one screen. A device that cannot be told apart is left to the browser.
const turns = useMediaQuery('(prefers-reduced-motion: no-preference)')

onMounted(() => {
  let last = 0
  let all: number[] = []
  // A wheel: the page is on its way, and the push that sent it.
  let notched = false
  let turning = false
  let spent = false
  let notch = 0
  let watch = 0
  // A trackpad: which way it is going, and how far it got that way.
  let direction = 0
  let furthest = 0
  let leaning = false
  let rested: ReturnType<typeof setTimeout> | undefined

  // Each screen with where it begins. The pinned column is a screen only where it is not pinned.
  function places() {
    const screens = document.querySelectorAll<HTMLElement>('.photo-hero, .listening .pin, .listening .side > section, .listening ~ .avalon')
    return [...screens]
      .filter(screen => screen.offsetHeight && getComputedStyle(screen).position !== 'sticky')
      .map(screen => [
        screen,
        Math.round(screen.getBoundingClientRect().top + window.scrollY),
      ] as const)
  }

  // Where the screens begin, top to bottom.
  function stops() {
    return [
      ...new Set(places().map(([, top]) => top)),
    ].sort((a, b) => a - b)
  }

  // A panel that scrolls by itself, such as the player's queue, keeps its wheel.
  function scrollsInside(target: EventTarget | null) {
    let node = target instanceof Element
      ? target
      : null
    for (; node && node !== document.documentElement; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(node).overflowY))
        return true
    }
    return false
  }

  // The snap alone sends a trackpad back unless it went past half a screen. Here a sixth of the
  // way is enough: from there every stop but the one ahead is switched off (see avalon.css), so
  // the browser's own snap carries the page on. No argument switches them all back on.
  function lean(target?: number) {
    leaning = target !== undefined
    const passed = new Set(leaning
      ? places().filter(([, top]) => top !== target).map(([screen]) => screen)
      : [])
    // Whatever was switched off comes back, even a screen that a resized window has since hidden.
    for (const screen of document.querySelectorAll('[data-passed]')) {
      if (!passed.has(screen as HTMLElement))
        screen.removeAttribute('data-passed')
    }
    for (const screen of passed)
      screen.setAttribute('data-passed', '')
  }

  // Wait for the page to arrive, or to stop short because something else took over.
  function land(to: number) {
    let previous = window.scrollY
    let still = 0
    let frames = 0
    turning = true
    cancelAnimationFrame(watch)
    const check = () => {
      const here = window.scrollY
      still = here === previous
        ? still + 1
        : 0
      previous = here
      if (Math.abs(here - to) <= 1 || still >= 12 || ++frames > 180)
        turning = false
      else
        watch = requestAnimationFrame(check)
    }
    watch = requestAnimationFrame(check)
  }

  function trackpad() {
    const here = window.scrollY
    // The direction flips only on a clear move back, not on the jitter of a lifting finger.
    const moved = here - furthest
    if (!direction) {
      direction = Math.abs(moved) > 2
        ? Math.sign(moved)
        : 0
    }
    else if (moved * direction < -24) {
      direction = -direction
    }
    if (moved * direction > 0)
      furthest = here

    const before = all.findLast(top => top <= here + 1)
    const after = all.find(top => top > here + 1)
    let to: number | undefined
    if (direction && before !== undefined && after !== undefined && here - before > 1) {
      // A screen taller than the window scrolls freely down to its foot, where its last
      // windowful begins. From there on it turns like any other.
      const foot = Math.max(before, after - window.innerHeight)
      const [from, goal] = direction > 0
        ? [foot, after]
        : [after, before]
      if (here > foot - 1 && Math.abs(here - from) * 6 >= after - foot)
        to = goal
    }
    lean(to)
    // The stops come back as soon as the trackpad goes quiet. By then the browser has chosen
    // where to land, and anything else that scrolls the page finds every stop in place.
    clearTimeout(rested)
    rested = setTimeout(lean, 60)
  }

  useEventListener(window, 'wheel', (event: WheelEvent) => {
    if (!turns.value || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || document.querySelector('dialog[open]'))
      return
    const fresh = event.timeStamp - last > 240
    last = event.timeStamp
    if (fresh) {
      // A wheel reports whole steps of 120, or lines instead of pixels. A trackpad reports the
      // pixels it moved. The rest of the gesture is treated like its start.
      const steps = (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0
      notched = event.deltaMode !== 0 || (steps !== 0 && steps % 120 === 0 && steps !== -3 * event.deltaY)
      spent = false
      direction = 0
      furthest = window.scrollY
      all = stops()
    }
    if (scrollsInside(event.target))
      return
    if (!notched) {
      trackpad()
      return
    }
    if (turning) {
      event.preventDefault()
      return
    }

    // Forward: to the next screen once it is no more than a window away, which is also where a
    // screen taller than the window ends. Back: from the top of a screen to the one before, or to
    // the foot of it if it is the taller. Anywhere else inside a tall screen the scroll is free.
    const here = window.scrollY
    const at = all.findIndex(top => Math.abs(top - here) < 2)
    const next = all.find(top => top > here + 1)
    let to: number | undefined
    if (event.deltaY > 0 && next !== undefined && next - here <= window.innerHeight + 2)
      to = next
    else if (event.deltaY < 0 && at > 0)
      to = Math.max(all[at - 1], all[at] - window.innerHeight)
    if (to === undefined)
      return

    // One push turns one page. What follows it without a pause counts again only if it is as
    // strong as the push was, so that momentum fading out does not turn a second page.
    event.preventDefault()
    const size = Math.abs(event.deltaY)
    if (spent && size < notch)
      return
    spent = true
    notch = size
    land(to)
    window.scrollTo({ top: to, behavior: 'smooth' })
  }, { passive: false })

  // Sooner still if the page moves with no push behind it: that is the snap setting off.
  useEventListener(window, 'scroll', () => {
    if (leaning && performance.now() - last > 30)
      lean()
  }, { passive: true })

  // They also come back at once when anything but the trackpad takes over: the keyboard, a
  // click, a finger, or focus moving on.
  useEventListener(window, [
    'scrollend',
    'keydown',
    'pointerdown',
    'touchstart',
    'focusin',
  ], () => lean(), { capture: true, passive: true })

  // A resized window may lay the screens out anew, so the next push starts from scratch.
  useEventListener(window, 'resize', () => {
    lean()
    last = 0
  }, { passive: true })

  // A snap already on its way finishes even when Tab has moved focus elsewhere, and can leave
  // the focused link outside the window. For a moment after focus moves, a scroll that ends
  // with it out of sight brings it back, unless the reader has scrolled on since.
  let focused: Element | null = null
  let tries = 0
  let minding: ReturnType<typeof setTimeout> | undefined
  function forget() {
    focused = null
  }
  useEventListener(window, 'focusin', (event: FocusEvent) => {
    tries = 0
    focused = event.target instanceof Element
      ? event.target
      : null
    clearTimeout(minding)
    minding = setTimeout(forget, 800)
  }, { passive: true })
  useEventListener(window, ['wheel', 'touchstart', 'pointerdown'], forget, { passive: true })
  // So has a reader who pressed any key but Tab, such as Page Down.
  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (event.key !== 'Tab')
      forget()
  }, { passive: true })
  useEventListener(window, 'scrollend', () => {
    if (!focused?.matches(':focus-visible'))
      return
    const { top, bottom } = focused.getBoundingClientRect()
    if (bottom <= 0 || top >= window.innerHeight) {
      focused.scrollIntoView({ block: 'nearest' })
      // The snap may win once more, but this must not turn into a tug of war.
      if (++tries >= 3)
        forget()
    }
  })

  onBeforeUnmount(() => {
    clearTimeout(rested)
    clearTimeout(minding)
    cancelAnimationFrame(watch)
    lean()
  })
})
</script>

<template>
  <section class="listening" aria-label="听歌室">
    <div class="pin">
      <div class="collage">
        <div class="turntable" aria-hidden="true">
          <span class="vinyl"><img src="../../assets/music/netease-note.svg" alt=""></span>
          <img class="tonearm" src="../../assets/music/tonearm.svg" alt="">
        </div>
        <p class="eyebrow" lang="en">
          The Listening Room
        </p>
        <h2 class="title">
          <span>网<b>抑</b>云</span>
          <img src="../../assets/music/heart-title.svg" alt="">
        </h2>
        <h3 class="label playlists-label">
          <span lang="en">My Playlists</span><small>我的歌单</small>
        </h3>
        <ul class="playlists">
          <li v-for="list in playlists" :key="list.title">
            <a :href="list.href" target="_blank" rel="noopener" :title="`在网易云音乐打开「${list.title}」`">
              <img class="cover" :src="list.cover" alt="" width="360" height="360" loading="lazy">
              <span class="info">
                <span class="name">{{ list.title }}<small>{{ list.count }} 首</small></span>
                <img src="../../assets/music/play.svg" alt="">
              </span>
            </a>
          </li>
        </ul>
        <h3 class="label loved-label">
          <span lang="en">Recently Loved</span><small>最近喜欢</small>
          <img src="../../assets/music/heart.svg" alt="">
        </h3>
        <ol class="loved">
          <li v-for="track in recentlyLoved" :key="track.id">
            <a :href="track.href" target="_blank" rel="noopener" :title="`播放《${track.title}》`" :aria-current="track.id === current?.id || undefined" @click="tune($event, track)">
              <img :src="track.cover" alt="" width="120" height="120" loading="lazy">
              <span class="name">{{ track.title }}<small>{{ track.date }} · {{ track.artist }}</small></span>
            </a>
          </li>
        </ol>
        <p class="verse" lang="en">
          Songs for the late hours,<br>kept like pressed flowers,<br>played until they fade.
        </p>
        <p class="source">
          数据来自网易云音乐<span>·</span>截至 {{ account.updated }}
          <img src="../../assets/music/heart-foot.svg" alt="">
        </p>
      </div>
    </div>
    <div class="side">
      <slot />
    </div>
  </section>
</template>

<style scoped>
/* Zhi Mang Xing. See /licenses/zhi-mang-xing.txt. */
@font-face { font-family: Brush; src: url('../../assets/music/zhi-mang-xing.woff2'); font-display: swap }

/* Lengths follow Avalon's root scale: 1rem is 10px of the 1440 × 832 design. */
.listening {
  --gray: #6f747e;
  --card: #fffcfa;
  --wall: #ebe6e0;
  --wall-edge: #d9d1c8;
  --rule: #d3cac0;
  --brick: #b83b32;
  --accent: #703536;
  --verse: #4a5c6a;
  --pad: 6rem;
  --panel-height: 83.2rem;
  /* Space beside the centered design on wide, short screens. */
  --bleed: max(0px, (100vw - 144rem) / 2);
  position: relative;
  overflow: clip;
  display: grid;
  /* The collage gives way first: just above the single-column breakpoint 144rem is wider than the window. */
  /* --tuck is the width it lost; the record and the verse move left by that much instead of being cut off. */
  grid-template-columns: minmax(0, 1fr) minmax(0, 87.6rem) 56.4rem minmax(0, 1fr);
  background: var(--paper);
  color: var(--ink);
  font: 1.3rem/1.4 Inter, system-ui, sans-serif;
}
html.dark .listening {
  --gray: #a1b3c1;
  --card: #212e3a;
  --wall: #1c2732;
  --wall-edge: #2c3a47;
  --rule: #384855;
  --accent: #e0958d;
  --verse: #a1b3c1;
}
:where(.listening) :where(h2,h3,p,ul,ol) { margin: 0; padding: 0; list-style: none }
:where(.listening) img { display: block }
.collage { position: relative; overflow: clip }
.side { grid-column: 3 / 5; min-width: 0; background: var(--wall); border-left: 1px solid var(--wall-edge) }

.eyebrow,.label { display: flex; align-items: center; color: var(--blue); white-space: nowrap; text-transform: uppercase }
.eyebrow { gap: 1.9rem; font: 600 1.4rem/1.7rem Cormorant, serif; letter-spacing: .21rem }
.eyebrow::after { content: ''; width: 6.6rem; height: 1px; background: #a4adb2 }
.label { gap: 1rem; font: 600 1.3rem/1.7rem Cormorant, serif; letter-spacing: .18rem }
.label small { color: var(--gray); font: 1.2rem/1.7rem var(--song); letter-spacing: .08rem }
.label img { width: 1rem }
.title { display: grid; place-items: center; color: var(--blue) }
.title span { rotate: -4deg; font: 10.4rem/11.4rem Brush, Wenkai, cursive; letter-spacing: .7rem; white-space: nowrap }
.title b { font-weight: inherit; color: var(--accent) }
.title img { position: absolute; width: 1.1rem; rotate: 12deg }

.playlists { display: flex; gap: 6.2rem }
.playlists a {
  display: block;
  position: relative;
  width: 17.248rem;
  border: .088rem solid #24211c24;
  border-radius: .352rem;
  background: var(--card);
  box-shadow: 0 .088rem .176rem #241d1724, 0 .528rem 1.408rem #241d1733;
}
.playlists .cover { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: .264rem .264rem 0 0 }
/* Washi tape on the first sleeve. */
.playlists li:first-child a::before {
  content: '';
  position: absolute;
  left: 5.96rem;
  top: -1.05rem;
  width: 7rem;
  height: 2rem;
  rotate: -4deg;
  background: #e3d3b4db;
  box-shadow: 0 1px 2px #241d171f;
}
.info { display: flex; align-items: center; justify-content: space-between; padding: .704rem 1.056rem .792rem }
.info img { width: 1.232rem }
.name { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.name small { display: block; overflow: hidden; text-overflow: ellipsis; color: var(--gray) }
.info .name { width: 12.848rem; font: 500 1.3rem/1.7rem var(--song); letter-spacing: .0264rem }
.info small { margin-top: .088rem; font: 1.1rem/1.4rem Inter, sans-serif; letter-spacing: 0 }
html.dark :is(.info img, .tonearm) { filter: brightness(2.55) saturate(.45) }

.loved { display: grid; gap: 1.2rem }
.loved a { display: flex; align-items: center; gap: 1.246rem }
.loved img {
  flex: none;
  width: 4.628rem;
  height: 4.628rem;
  border-radius: .534rem;
  object-fit: cover;
  box-shadow: 0 0 0 .0668rem #24211c1a, 0 .178rem .445rem #241d1733;
}
.loved .name { width: 18.156rem; font: 500 1.35rem/1.8rem Inter, system-ui, sans-serif }
.loved small { margin-top: .267rem; font: 1.1rem/1.5rem Inter, system-ui, sans-serif }
.loved [aria-current] .name { color: var(--brick) }
.loved [aria-current] small { color: var(--gray) }

.verse { color: var(--verse); font: italic 500 1.4rem/1.9rem Cormorant, serif; letter-spacing: .02rem; white-space: nowrap; pointer-events: none }
.source { display: flex; align-items: center; color: var(--gray); font: 1.15rem/1.7rem var(--song); letter-spacing: .06rem; white-space: nowrap }
.source span { margin: 0 1rem }
.source img { width: 1rem; margin-left: 1.1rem }

/* Sound waves, the record and the tonearm share one square centered on the spindle. */
.turntable {
  position: absolute;
  width: 68rem;
  height: 68rem;
  background: center / 63.53% no-repeat url('../../assets/music/wave-1.svg'),
    center / 81.18% no-repeat url('../../assets/music/wave-2.svg'),
    center / 100% no-repeat url('../../assets/music/wave-3.svg');
  pointer-events: none;
}
.vinyl { position: absolute; inset: 0; display: grid; place-items: center }
.vinyl::before {
  content: '';
  grid-area: 1 / 1;
  width: 32rem;
  height: 32rem;
  border-radius: 50%;
  rotate: -7deg;
  background-image: url('../../assets/music/vinyl-label.svg'), url('../../assets/music/vinyl-press.svg'),
    url('../../assets/music/vinyl-runout.svg'), url('../../assets/music/vinyl-edge.svg'),
    url('../../assets/music/vinyl-light.webp'), url('../../assets/music/vinyl-grooves.svg'),
    url('../../assets/music/vinyl-base.svg'), url('../../assets/music/vinyl-rim.svg');
  background-size: 47.5%, 49.375%, 62.75%, 96%, 96.75%, 100%, 97.5%, 100%;
  background-position: center;
  background-repeat: no-repeat;
  filter: drop-shadow(0 .16rem .2rem #241d172e) drop-shadow(0 .96rem 1.2rem #241d1738);
}
.vinyl img { grid-area: 1 / 1; position: relative; width: 11rem; translate: -.4rem }
.tonearm { position: absolute; left: 40.4rem; top: 14.2rem; width: 8.27rem }

@media (width > 990px) {
  /* Pin for the height of the two right panels. On short screens, scroll the
     top of the collage out first so its last links always remain reachable. */
  .listening {
    --pin-top: min(0px, 100dvh - var(--panel-height));
    /* Keep the next shelf out of the profile on taller laptop screens. */
    --panel-space: clamp(0px, 100dvh - var(--panel-height), 24rem);
  }
  .pin {
    grid-column: 2;
    position: sticky;
    top: var(--pin-top);
    align-self: start;
    display: grid;
    align-items: center;
    height: max(100dvh, var(--panel-height));
    container-type: inline-size;
  }
  .side { display: grid; grid-auto-rows: calc(var(--panel-height) + var(--panel-space)) }
  .collage { --tuck: max(0px, 87.6rem - 100cqw); height: var(--panel-height) }
  .collage > * { position: absolute }
  .turntable { left: calc(36.8rem - var(--tuck)); top: 31.5rem }
  .eyebrow { left: 9.6rem; top: 2.4rem }
  .title { left: 8.5rem; top: 3.442rem; width: 30.2234rem; height: 13.43rem }
  .title img { left: 33.56rem; top: 1.96rem }
  .playlists-label { left: 9.6rem; top: 16.6rem }
  .playlists { left: 9.6rem; top: 19.5rem }
  .loved-label { left: 9.6rem; top: 45.1rem }
  .loved { left: 9.6rem; top: 48.6rem }
  .verse { left: calc(41.3rem - var(--tuck)); top: 53.5rem }
  .source { left: 9.6rem; top: 78.8rem }
}
@media (hover: hover) {
  .loved a:hover .name { text-decoration: underline; text-underline-offset: .3em; text-decoration-thickness: 1px }
  .loved a:hover small { text-decoration: none }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .playlists a { transition: translate .36s var(--ease), box-shadow .36s var(--ease) }
  .playlists li:hover a,.playlists a:focus-visible { translate: 0 -.4rem; box-shadow: 0 .088rem .176rem #241d1724, 0 1rem 2rem #241d1738 }
  .playlists li:hover a:not(:focus-visible) { transition-delay: 80ms }
}
/* Below the two-column width the collage becomes a single column and the record peeks in from the right. */
@media (max-width: 990px) {
  .listening { --pad: 6vw; --bleed: 0px; display: block }
  .collage { display: flex; flex-direction: column; align-items: flex-start; padding: 4.4rem var(--pad) 3.6rem }
  .side { border-left: 0; border-top: 1px solid var(--wall-edge) }
  .turntable { right: -36rem; bottom: -11.5rem; scale: .8 }
  .title { position: relative; margin: 1.6rem 0 2.2rem -.6rem }
  .title span { font-size: 8.6rem; line-height: 9.4rem }
  .title img { right: -2.4rem; top: 1.2rem }
  .playlists { width: 100%; margin-top: 1.4rem; gap: min(6.2rem, 4vw) }
  .playlists li { flex: 0 1 17.248rem; min-width: 0 }
  .playlists a { width: auto }
  .playlists li:first-child a::before { left: 32% }
  .info .name { width: auto; flex: 1 }
  .info img { margin-left: .6rem }
  .loved-label { margin-top: 3.8rem }
  .loved { position: relative; margin-top: 1.6rem }
  .verse { position: absolute; left: 44%; bottom: 13rem }
  .source { position: relative; margin-top: 2.8rem }
}
@media (max-width: 680px) {
  .verse,.tonearm,.info img { display: none }
  /* A phone goes from the playlists straight to the record wall. */
  .side :deep(section:has(> .profile)) { display: none }
  .loved .name { width: min(18.156rem, 100vw - var(--pad) - 20rem) }
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (animation-range: entry calc(100% - 14rem) entry 100%) {
    .listening {
      view-timeline-name: --room;
      animation: open-page linear both;
      animation-timeline: --room;
      animation-range: entry 60% entry 100%;
    }
    @keyframes open-page {
      from { clip-path: inset(0 round min(4svh, 4vw) min(4svh, 4vw) 0 0) }
      to { clip-path: inset(0 round 0px) }
    }
    @media (width > 990px) {
      /* Track each entrance independently so reversing the scroll retraces it. */
      .side, .side :deep(.wall > section), .side :deep(.note) {
        animation: slide-in cubic-bezier(.22,.64,.32,1) both;
        animation-timeline: view();
        animation-range: entry 0% entry 88%;
      }
      .side :deep(.note) { --slide: 3.6rem }
      .side:has(:focus-visible), .side :deep(:is(.note, .wall > section):has(:focus-visible)) { animation: none }
      @keyframes slide-in {
        from { translate: var(--slide, 9.6rem) 0; opacity: .4 }
        to { translate: 0 0; opacity: 1 }
      }

      /* Only soften the two edges of sticky. The last 4.2rem of entry
         decelerate to rest; leaving follows the same curve in reverse. */
      .collage {
        --stop: calc(100% - var(--pin-top));
        animation-name: room-arrive, room-leave;
        animation-duration: auto;
        animation-timing-function: ease-in-out;
        animation-timeline: --room;
        animation-range: entry calc(var(--stop) - 14rem) entry var(--stop), exit 0% exit 14rem;
      }
      @keyframes room-arrive {
        70% { translate: 0 -1.6rem; animation-timing-function: cubic-bezier(.33,0,.67,.14) }
      }
      @keyframes room-leave {
        0% { translate: 0 0; animation-timing-function: cubic-bezier(.33,.86,.67,1) }
        30% { translate: 0 1.6rem }
      }
    }
  }
}
</style>
