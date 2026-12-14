<script setup lang="ts">
import { shelves } from '../../data/music'
import { current, tune } from './player'
</script>

<template>
  <div class="wall" :class="{ 'with-player': current }">
    <section v-for="shelf in shelves" :key="shelf.kind" :class="shelf.kind">
      <h3>
        <span lang="en">{{ shelf.heading }}</span>{{ shelf.title }}<small>{{ shelf.note }}</small>
      </h3>
      <ul>
        <li v-for="record in shelf.records" :key="record.id">
          <a
            class="record" :href="record.href" target="_blank" rel="noopener"
            :aria-label="`播放《${record.title}》，${record.artist}${record.plays ? `，${record.plays} 次` : ''}`"
            :aria-current="record.id === current?.id || undefined" @click="tune($event, record)"
          >
            <!-- The cover doubles as the disc print on a CD and as the paper label on vinyl. -->
            <span class="disc" :data-song="record.id"><img :src="record.cover" alt="" loading="lazy"><i /></span>
            <span class="sleeve"><img :src="record.cover" alt="" width="300" height="300" loading="lazy"></span>
            <span v-if="record.plays" class="plays">{{ record.plays }} 次</span>
            <span class="credit"><b>{{ record.title }}</b><small>{{ record.artist }}</small></span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.wall {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2.2rem;
  width: calc(56.4rem - 1px);
  height: 100%;
  padding: 0 var(--pad);
}
h3,ul { margin: 0; padding: 0; list-style: none }
h3 {
  display: flex;
  align-items: center;
  gap: 1.2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--rule);
  color: var(--blue);
  font: 500 1.3rem/1.9rem var(--song);
  letter-spacing: .1rem;
  white-space: nowrap;
}
h3 span { font: 600 1.4rem/1.7rem Cormorant, serif; letter-spacing: .21rem; text-transform: uppercase }
h3 small { margin-left: auto; color: var(--gray); font: 1.15rem/1.7rem var(--song); letter-spacing: .06rem }
/* Each track includes the fully extended disc. Only the disc moves inside it. */
ul {
  display: grid;
  grid-template-columns: repeat(2, 19.1em);
  justify-content: space-between;
  gap: 2.5em 3.2em;
  margin-top: 1.2rem;
  font-size: 1rem;
}
.record {
  --sleeve: 11.5em;
  display: block;
  position: relative;
  isolation: isolate;
  height: var(--sleeve);
  color: white;
}
.record:focus-visible { outline: 2px solid var(--blue); outline-offset: .35em; border-radius: .4em }
.record > * { position: absolute }

.disc {
  z-index: -1;
  right: 0;
  top: .2em;
  width: calc(var(--sleeve) - .4em);
  aspect-ratio: 1;
  translate: -2.28em;
  overflow: hidden;
  border-radius: 50%;
  box-shadow: 0 .11em .07em -.04em #100d159e, .08em .31em .46em -.18em #140f1a75, .08em .56em 1em -.5em #140f1a42;
}
.disc :is(img,i),.disc::after,.disc i::before { position: absolute }
.disc i { inset: 0; border-radius: inherit; background-repeat: no-repeat; background-position: center }
/* Only the reflection turns. The print, hub and grooves stay on the same axis. */
.disc i::before {
  content: '';
  inset: 0;
  rotate: var(--reflection, 0deg);
  background: conic-gradient(from -4deg, transparent 4%, #fff3 11%, transparent 18%, #15102110 19%,
    transparent 23%, #fff2 27%, transparent 32%, #10081721 42%, transparent 47%, #fff2 62%, transparent);
}

/* New CDs use the cover's own colours. The art direction for each existing
   print follows the song ID, so a sync can reorder the shelf. */
.cd .disc {
  background: center / 100% no-repeat url('../../assets/music/cd-base.webp');
}
.cd .disc img { inset: -10%; width: 120%; height: 120%; object-fit: cover; opacity: .7; filter: blur(.55em) saturate(1.4) }
/* One Last Kiss — detail from the blue edge of the line drawing. */
.cd .disc[data-song="1835122771"] {
  background:
    radial-gradient(ellipse 37% 47% at 98% 25%, #ff916c, #ff9fa8 40%, transparent),
    radial-gradient(ellipse 54% 38% at 82% 78%, #9cebf2, #8eb3fb 46%, transparent),
    linear-gradient(50deg, #ffae82, #fff6d6 33%, #cba5e3 58%, #ff7088 87%);
}
.cd .disc[data-song="1835122771"] img {
  inset: -43% 0 auto auto;
  width: 189%;
  height: 189%;
  opacity: .64;
  filter: saturate(2);
  mix-blend-mode: multiply;
}
/* 恋爱循环 — the branches along the opposite edge of the cover. */
.cd .disc[data-song="437250680"] {
  background: radial-gradient(ellipse at 96% 16%, #fff494, #ffc744 26%, transparent 50%),
    radial-gradient(ellipse at 74% 68%, #fff4b6, #ffbe3c 33%, #f76f28 59%);
}
.cd .disc[data-song="437250680"] img {
  inset: -91% -7% auto auto;
  width: 255%;
  height: 255%;
  rotate: 161deg;
  opacity: .61;
  filter: saturate(1.55);
  mix-blend-mode: multiply;
}
/* 悪魔の子 and Cry For Me — graphite and translucent red. */
.cd .disc[data-song="1910623420"] {
  background: conic-gradient(from -24deg, #3d3d44, #15151c 12%, #66666b 21%, #242328 30%, #14111a 39%, #514e4b 48%, #14111a 61%, #3d3d44);
}
.cd .disc[data-song="1910623420"] img { mix-blend-mode: overlay; opacity: .42 }
.cd .disc[data-song="3390118974"] {
  background: radial-gradient(ellipse 58% 70% at 74% 105%, #ffbd8b, #fc382d 43%, transparent),
    radial-gradient(ellipse at 53% 4%, #f32622, #af102c 28%, #3b1326 64%);
}
.cd .disc[data-song="3390118974"] img { mix-blend-mode: soft-light; opacity: .27 }
.cd .disc i {
  opacity: .78;
  background-image: radial-gradient(circle closest-side, transparent 94%, #0002 96%, #fffa 97%, #ffffff15 98%, #14132594),
    url('../../assets/music/cd-rings.svg');
  background-size: 100%;
  box-shadow: inset 0 -.1em .09em #0c101a60, inset 0 0 .12em #ffffff59;
}
.cd .disc::after {
  content: '';
  inset: 35%;
  border-radius: 50%;
  background:
    radial-gradient(circle closest-side, var(--wall) 32%, #2b2831ec 34%, #ffffff70 38%, transparent 40% 72%, #1e1a2555 74%, #fff5 77%, transparent 81%),
    conic-gradient(from 15deg, #f8f4feab, #615c6dbd, #eeedf0a6, #ffffff84, #bab1c783, #43424a7e, #fff8, #f8f4feab);
  box-shadow: 0 0 0 .055em #fff6, 0 0 0 .12em #11101938, 0 0 0 .33em #0d0e1414;
}
.vinyl .disc { background: #232328 }
.vinyl .disc i {
  box-shadow: inset 0 0 0 .06em #ffffff24;
  background-image: url('../../assets/music/disc-light.webp'), url('../../assets/music/grooves/01.svg'),
    url('../../assets/music/grooves/02.svg'), url('../../assets/music/grooves/03.svg'),
    url('../../assets/music/grooves/04.svg'), url('../../assets/music/grooves/05.svg'),
    url('../../assets/music/grooves/06.svg'), url('../../assets/music/grooves/07.svg'),
    url('../../assets/music/grooves/08.svg'), url('../../assets/music/grooves/09.svg'),
    url('../../assets/music/grooves/10.svg'), url('../../assets/music/grooves/11.svg');
  background-size: 100%, 95%, 90%, 85%, 80%, 75%, 70%, 65%, 60%, 55%, 50%, 45%;
}
.vinyl .disc i::before {
  background: conic-gradient(from -5deg, transparent 6%, #ffffff06 16%, #b5c7d02b 24%, #ebe3cd0d 28%,
    transparent 34%, #0003 43%, #ffffff26 72%, transparent 90%);
}
.vinyl .disc img { z-index: 1; inset: 0; margin: auto; width: 36.25%; height: auto; aspect-ratio: 1; border-radius: 50%; object-fit: cover }
.vinyl .disc::after {
  content: '';
  z-index: 2;
  inset: 47.8125%;
  border-radius: 50%;
  background: var(--wall);
  box-shadow: inset 0 .06em .1em #0d0a0da6, 0 .04em .06em #ffffff70;
}

/* The contact shadow stays at the sleeve edge as the disc slides out. */
.sleeve {
  left: 0;
  top: 0;
  width: var(--sleeve);
  height: 100%;
  overflow: hidden;
  border-radius: .07em;
  box-shadow: .15em .04em 0 -.02em #393439, .22em .09em .38em -.06em #0d0811c4,
    .64em .14em .96em -.31em #110a1d8c, .04em .34em .77em -.29em #100f1650;
}
.sleeve img { width: 100%; height: 100%; object-fit: cover }
.sleeve::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(110deg, #fff2, transparent 49%),
    linear-gradient(90deg, #fff1, #10081e38 1%, #fff2 1.8%, transparent 2.8% 98.3%, #15102385 99.5%, #fff5),
    linear-gradient(#0c061729, transparent 26% 43%, #0f0a1982 70%, #0c0a12e6);
  box-shadow: inset 0 .09em .09em #fff4, inset 0 -.12em .05em #110d1744, inset -.08em 0 .07em #ffffff39;
}
.cd .sleeve { border-radius: .12em }
.cd .sleeve::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 6%;
  width: .14em;
  background: linear-gradient(90deg, #19161c38, #fff4, transparent);
}
.plays {
  left: .8116em;
  top: .7305em;
  padding: .1623em .5682em;
  border: .0608em solid #ffffff2e;
  border-radius: .7305em;
  background: #100d17a6;
  color: #ffffffeb;
  font: 500 .95em/1.3684 Inter, sans-serif;
  letter-spacing: .0243em;
  white-space: nowrap;
}
.cd .plays { left: 1.15em }
.credit {
  --indent: .925em;
  left: var(--indent);
  bottom: .8em;
  width: calc(var(--sleeve) - var(--indent) - .9em);
  filter: drop-shadow(0 .0771em .1157em #00000080);
}
.cd .credit { --indent: 1.15em }
.credit :is(b,small) { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.credit b { font: 500 1.2em/1.25 Inter, system-ui, sans-serif }
.credit small { margin-top: .0771em; color: #ffffffd1; font: 1em/1.3 Inter, system-ui, sans-serif }

/* The record in the player stays pulled out of its sleeve. */
.record:is([aria-current],:focus-visible) .disc { translate: 0; --reflection: 14deg }

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .disc { transition: translate .45s var(--ease) var(--delay, 0s) }
  .disc i::before { transition: rotate .45s var(--ease) var(--delay, 0s) }
  .record:hover:not(:focus-visible) .disc { translate: 0; --reflection: 14deg; --delay: 80ms }
}
@media (width > 990px) {
  /* Keep the last sleeve above the floating bar at the bottom snap point. */
  .wall { container-type: size }
  .wall.with-player { padding-bottom: calc(7.6rem + env(safe-area-inset-bottom)) }
  /* Five 11.5em rows and three 2.5em gaps share the height below the headings. */
  ul { font-size: min(1rem, (100cqh - 12.6rem) / 65) }
}
@media (width > 990px) and (prefers-reduced-motion: no-preference) {
  .wall { transition: padding-bottom .25s var(--ease) }
}
@media (max-width: 990px) {
  .wall { width: auto; height: auto; padding-block: 4rem; container-type: inline-size }
  /* Two 19.1em tracks plus the minimum 3.2em gutter. */
  ul { justify-content: space-around; font-size: min(1rem, 100cqw / 41.4) }
}
</style>
