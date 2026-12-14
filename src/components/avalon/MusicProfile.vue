<script setup lang="ts">
import avatar from '../../assets/music/avatar.webp'
import banner from '../../assets/music/banner.webp'
import { account, notes, nowPlaying } from '../../data/music'
import { current, tune } from './player'
</script>

<template>
  <div class="profile">
    <header class="banner">
      <img :src="banner" alt="" width="900" height="320">
      <p class="eyebrow">
        <span lang="en">My Profile</span><small>我的主页</small>
      </p>
      <span class="mood"><img src="../../assets/music/mood.svg" alt="">{{ account.mood }}</span>
    </header>
    <div class="identity">
      <img class="avatar" :src="avatar" :alt="`${account.name}的头像`" width="240" height="240">
      <h3>
        {{ account.name }}
        <span class="vip"><img src="../../assets/music/vip-dot.svg" alt="">{{ account.vip }}</span>
      </h3>
      <p class="about">
        <b>{{ account.signature }}</b>
        <span>{{ account.details.join('   ·   ') }}</span>
      </p>
    </div>
    <dl class="stats">
      <div v-for="stat in account.stats" :key="stat.label">
        <dt>{{ stat.label }}</dt>
        <dd>{{ stat.value }}</dd>
      </div>
    </dl>
    <div class="tabs">
      <ul aria-label="主页栏目">
        <li>音乐</li>
        <li>播客</li>
        <li aria-current="true">
          笔记
        </li>
      </ul>
      <a class="play-all" :href="account.home" target="_blank" rel="noopener" title="播放这一页的歌" @click="tune($event)">
        <span><img src="../../assets/music/play-all.svg" alt=""></span>
        播放全部
        <small>{{ account.noteCount }} 篇笔记 · {{ account.songCount }} 首歌</small>
      </a>
    </div>
    <article v-for="note in notes" :key="note.datetime" class="note">
      <img class="face" :src="avatar" alt="" width="240" height="240" loading="lazy">
      <p class="byline">
        <b>{{ account.name }}</b>
        <span class="vip"><img src="../../assets/music/vip-dot.svg" alt="">{{ account.vip }}</span>
        <time :datetime="note.datetime">{{ note.date }}</time>
        <i class="icon more" aria-hidden="true" />
      </p>
      <p class="text" :title="note.text">
        {{ note.text }}
      </p>
      <a class="song" :href="note.song.href" target="_blank" rel="noopener" :title="`播放《${note.song.title}》`" @click="tune($event, note.song)">
        <span class="art">
          <img :src="note.song.cover" alt="" width="120" height="120" loading="lazy">
          <img src="../../assets/music/play-card.svg" alt="">
        </span>
        <b>{{ note.song.title }}</b>
        <small>{{ note.song.artist }}</small>
      </a>
      <ul class="actions">
        <li><i class="icon share" aria-hidden="true" />分享</li>
        <li><i class="icon comment" aria-hidden="true" />评论</li>
        <li :class="{ liked: note.likes }">
          <i class="icon like" aria-hidden="true" />{{ note.likes || '赞' }}
        </li>
      </ul>
    </article>
    <a class="playing" :class="{ away: current }" :href="nowPlaying.href" target="_blank" rel="noopener" :title="`播放《${nowPlaying.title}》`" @click="tune($event, nowPlaying)">
      <span class="disc"><img :src="nowPlaying.cover" alt="" width="120" height="120" loading="lazy"></span>
      <b>{{ nowPlaying.title }}</b>
      <small>– {{ nowPlaying.artist }}</small>
      <i class="icon play-circle" aria-hidden="true" />
      <i class="icon queue" aria-hidden="true" />
    </a>
  </div>
</template>

<style scoped>
@font-face { font-family: Moda; src: url('../../assets/bodoni-moda.woff2'); font-display: swap }

/* The panel sits over the wall's left edge, as the banner does in the design. */
.profile { --tile: #f6f2ed; --bar: #fffdf9; position: relative; width: 56.4rem; height: 100%; margin-left: -1px }
html.dark .profile { --tile: #26333f; --bar: #2a3845 }
:where(.profile) :where(h3,p,ul,dl,dd) { margin: 0; padding: 0; list-style: none }
b { font-weight: 500 }
small { font-size: inherit }
.vip {
  display: inline-flex;
  align-items: center;
  gap: .3rem;
  flex: none;
  padding: .1rem .6rem .1rem .5rem;
  border-radius: .8rem;
  background: #22212b;
  color: #f3e3c8;
  font: 500 max(8px, .85rem)/1.3rem Inter, system-ui, sans-serif;
  letter-spacing: .04rem;
  white-space: nowrap;
}
.vip img { width: .6rem }
.icon { flex: none; width: 1.6rem; height: 1.6rem; background: currentColor; mask: center / contain no-repeat }
.more { mask-image: url('../../assets/music/icon-more.svg') }
.share { mask-image: url('../../assets/music/icon-share.svg') }
.comment { mask-image: url('../../assets/music/icon-comment.svg') }
.like { mask-image: url('../../assets/music/icon-like.svg') }
.play-circle { mask-image: url('../../assets/music/icon-play-circle.svg') }
.queue { mask-image: url('../../assets/music/icon-queue.svg') }

.banner { position: relative; overflow: hidden; width: calc(100% + var(--bleed)); height: 11.6rem; background: #3b332d; color: white }
.banner > img { width: 100%; height: 100%; object-fit: cover; filter: saturate(.5) brightness(.92) contrast(.94) }
.banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#15110e4d, #1c253099) }
.banner > :is(p,span) { position: absolute; z-index: 1 }
.eyebrow { left: var(--pad); top: 2.4rem; display: flex; align-items: baseline; gap: 1.2rem; white-space: nowrap }
.eyebrow span { color: #ffffffe6; font: 600 1.3rem/1.6rem Cormorant, serif; letter-spacing: .21rem; text-transform: uppercase }
.eyebrow small { color: #ffffffc7; font: 1.2rem/1.7rem var(--song); letter-spacing: .1rem }
.mood {
  right: calc(var(--pad) + var(--bleed));
  top: 2.2rem;
  display: flex;
  align-items: center;
  gap: .5rem;
  padding: .3rem 1rem .3rem .9rem;
  border: .075rem solid #ffffff2e;
  border-radius: 1.2rem;
  background: #ffffff29;
  color: #fffffff0;
  font: 500 1.15rem/1.6rem Inter, sans-serif;
}
.mood img { width: .8rem }

.identity { position: relative; height: 7.6rem; padding: .8rem var(--pad) 0 calc(var(--pad) + 10.2rem) }
.avatar {
  position: absolute;
  left: var(--pad);
  top: -4.4rem;
  width: 8.4rem;
  height: 8.4rem;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 0 0 .4rem var(--wall), 0 .4rem 1rem .4rem #241d1738;
}
h3 { display: flex; align-items: center; gap: .8rem; font: 600 2.2rem/3rem var(--song); letter-spacing: .06rem; white-space: nowrap }
.about { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; margin-top: .3rem; line-height: 1.8rem }
.about b { color: var(--blue); font: 500 1.25rem/1.8rem var(--song); letter-spacing: .12rem }
.about span { color: var(--gray); font-size: 1.1rem; white-space: pre }

.stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 var(--pad);
  padding: calc(1.1rem - 1px) 0;
  border-block: 1px solid var(--rule);
}
.stats div { position: relative; display: flex; flex-direction: column-reverse; align-items: center; width: 8.4rem }
.stats div + div::before { content: ''; position: absolute; left: calc(-.3rem - .5px); top: .6rem; width: 1px; height: 3rem; background: var(--rule) }
.stats dd { font: 500 2.2rem/2.7rem Moda, Bodoni, serif; letter-spacing: -.03rem }
.stats dt { color: var(--gray); font: 1.05rem/1.5rem var(--song); letter-spacing: .16rem; white-space: nowrap }

.tabs {
  display: flex;
  justify-content: space-between;
  height: 3.8rem;
  margin: 1.8rem var(--pad) 0;
  border-bottom: 1px solid var(--rule);
}
.tabs ul { display: flex; gap: 2.9rem; padding-top: .2rem; color: var(--gray); font: 1.5rem/2.2rem var(--song); letter-spacing: .1rem }
.tabs [aria-current] { position: relative; color: var(--ink); font-weight: 600 }
.tabs [aria-current]::after {
  content: '';
  position: absolute;
  inset: 2.8rem .1rem auto 0;
  height: .25rem;
  border-radius: .125rem;
  background: var(--brick);
}
.play-all { display: flex; align-items: center; gap: .8rem; height: 2.6rem; font: 500 1.3rem/1.8rem Inter, system-ui, sans-serif; white-space: nowrap }
.play-all span {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  padding-left: .1rem;
  border-radius: 50%;
  background: var(--brick);
  box-shadow: 0 .2rem .5rem #b83b3247;
}
.play-all img { width: 1.1rem }
.play-all small { color: var(--gray); font-size: 1.1rem; font-weight: 400 }

.note {
  position: relative;
  margin: 0 var(--pad);
  padding: 1.5rem 0 1.7rem 5.2rem;
  border-bottom: 1px solid var(--rule);
}
.tabs + .note { padding-top: 1.8rem }
.note:last-of-type { border: 0 }
.face { position: absolute; left: 0; width: 4rem; height: 4rem; border-radius: 50%; box-shadow: 0 0 0 .075rem #24211c1a }
.byline { display: grid; grid-template-columns: auto auto 1fr; align-items: center; column-gap: .6rem; height: 3.7rem }
.byline b { font: 500 1.4rem/2rem Inter, system-ui, sans-serif }
.byline time { grid-row: 2; grid-column: 1 / -1; align-self: start; margin-top: .2rem; color: var(--gray); font-size: 1.05rem; line-height: 1.5rem }
.byline .more { grid-area: 1 / 3; justify-self: end; color: var(--gray) }
.text { margin-top: 1.1rem; font: 1.45rem/2.5rem var(--song); letter-spacing: .03rem }
.song {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-content: center;
  column-gap: 1.1rem;
  height: 5.2rem;
  margin-top: 1rem;
  padding: 0 1.2rem 0 .7rem;
  border-radius: .9rem;
  background: var(--tile);
  box-shadow: inset 0 0 0 .075rem #24211c12;
}
.art { grid-row: 1 / 3; position: relative; display: grid; place-items: center; width: 3.8rem; height: 3.8rem }
.art img:first-child { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: .5rem; object-fit: cover }
.art img:last-child {
  position: relative;
  box-sizing: content-box;
  width: 1rem;
  padding: .4rem .35rem .4rem .45rem;
  border-radius: 50%;
  background: #1412166b;
}
.song b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 500 1.4rem/1.9rem Inter, system-ui, sans-serif }
.song small { margin-top: .2rem; color: var(--gray); font-size: 1.1rem; line-height: 1.5rem }
.actions { display: flex; margin-top: 1.3rem; color: var(--gray); font-size: 1.2rem; line-height: 1.7rem }
.actions li { display: flex; align-items: center; gap: .6rem; width: 8.4rem }
.actions .liked { color: var(--brick) }

.playing {
  position: absolute;
  inset: auto var(--pad) 1.6rem;
  display: flex;
  align-items: center;
  height: 4.6rem;
  padding-right: 1.9rem;
  border-radius: 2.3rem;
  background: var(--bar);
  box-shadow: inset 0 0 0 .075rem #24211c1a;
  filter: drop-shadow(0 .5rem .7rem #241d172e);
  white-space: nowrap;
}
.disc {
  flex: none;
  display: grid;
  place-items: center;
  width: 4.6rem;
  height: 4.6rem;
  margin-right: 1.2rem;
  background: center / 82.6% no-repeat url('../../assets/music/mini-groove.svg'),
    center / 100% no-repeat url('../../assets/music/mini-disc.svg');
}
.disc img { width: 3rem; height: 3rem; border-radius: 50%; object-fit: cover }
.playing b { overflow: hidden; text-overflow: ellipsis; font: 500 1.3rem/1.9rem Inter, system-ui, sans-serif }
.playing small { flex: 1; margin-left: .6rem; color: var(--gray); font-size: 1.2rem; line-height: 1.9rem }
.playing .play-circle { width: 2.4rem; height: 2.4rem; margin-left: 1rem }
.playing .queue { width: 2.1rem; height: 2.1rem; margin-left: 1.2rem }

@media (hover: hover) {
  .play-all:hover span { background: #a2322a }
  .song:hover b,.playing:hover b { text-decoration: underline; text-underline-offset: .3em; text-decoration-thickness: 1px }
}
@media (width > 990px) {
  /* Spread the extra height across the banner, both notes and the player. */
  .profile { --space: calc(var(--panel-space) / 8) }
  .banner { height: calc(11.6rem + 3 * var(--space)) }
  .note { padding-block: calc(1.5rem + var(--space)) calc(1.7rem + var(--space)) }
  .tabs + .note { padding-top: calc(1.8rem + var(--space)) }
  /* The panel has a fixed height here and notes come from the account: a long one shows two lines, its title the rest. */
  .text { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2 }
  .playing { bottom: calc(1.6rem + var(--space) / 2) }
  /* The floating player comes to rest on this spot, so the drawn bar steps aside while it is open. */
  .playing.away { visibility: hidden }
}
@media (max-width: 990px) {
  .profile { width: auto; height: auto; margin: 0; padding-bottom: 2.4rem }
  .stats div { flex: 1; width: auto; min-width: 0 }
  .stats div + div::before { left: -.5px }
  .tabs { flex-wrap: wrap; row-gap: .6rem; height: auto; padding-bottom: 1.2rem }
  .tabs [aria-current]::after { top: 2.6rem }
  .playing { position: relative; inset: auto; margin: 2.4rem var(--pad) 0 }
}
@media (max-width: 680px) {
  .actions li { width: auto; margin-right: 2.6rem }
}
</style>
