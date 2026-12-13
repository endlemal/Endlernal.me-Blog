<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { computed, ref } from 'vue'
import cover from '../../src/assets/archive/album.png'
import portrait from '../../src/assets/archive/portrait.png'
import city from '../../src/assets/city.png'
import './layout.css'

const sections = [
  { title: 'Camelot', label: '主页', href: '/' },
  { title: 'Avalon', label: '岛屿', href: '#avalon' },
  { title: 'Blog', label: '手记', href: '/posts' },
  { title: 'Endlernal', label: '我的', href: '/about' },
]
const books = [
  [
    'JANE EYRE',
    37,
    138,
    '#425b65',
    '#f3e3c8',
  ],
  ['小王子', 29, 113, '#d8c492', '#3b4040'],
  [
    'WALDEN',
    35,
    131,
    '#8d493b',
    '#fff1d4',
  ],
  ['山茶文具店', 32, 123, '#d7decf', '#394d4b'],
  ['夜航西飞', 35, 140, '#434b58', '#f1dbc3'],
  [
    '看不见的城市',
    36,
    127,
    '#ae7847',
    '#fff1dc',
  ],
  [
    '海边的卡夫卡',
    32,
    133,
    '#bcc5c4',
    '#283b48',
  ],
  ['雪国', 31, 109, '#566654', '#f5ebd9'],
] as const
const links = [
  { title: '游戏', icon: 'Gamepad2', href: '/garden/branches' },
  { title: '播客', icon: 'Group' },
  { title: '幻灯片', icon: 'Presentation' },
  { title: '项目', icon: 'Group1', href: '/projects' },
]
const images = [
  {
    src: city,
    title: 'Visual Diary',
    alt: '远眺城市暮色',
    caption: '暮色落在塔尖，远处的窗户一扇接一扇亮起来',
    date: new Date(2026, 10, 28, 16, 30),
  },
  {
    src: cover,
    title: 'Listening To',
    alt: '洒满阳光的教室',
    caption: 'M01 · Yuki Kajiura',
  },
  {
    src: portrait,
    title: 'Endlernal',
    alt: '窗边的插画',
    caption: '谢谢你来到我的「阿瓦隆」',
  },
]
const asset = (name: string) => new URL(`./assets/img${name}.svg`, import.meta.url).href
const selected = ref(0)
const current = computed(() => images[selected.value])
const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 10000)
const stamp = computed(() => {
  const d = current.value.date
  if (!d)
    return ''
  const month = d.toLocaleString('en-US', { month: 'short' })
  if (d.getFullYear() !== now.value.getFullYear())
    return `${d.getFullYear()}/${month}`
  if (d.toDateString() !== now.value.toDateString())
    return `${month} ${d.getDate()}`
  return d.toTimeString().slice(0, 5)
})
const lightbox = ref<HTMLDialogElement>()
</script>

<template>
  <main id="avalon">
    <header>
      <a class="signature" href="/"><span><img src="./assets/imgLogo.svg" alt=""></span>endlernal</a>
      <nav aria-label="主导航">
        <a v-for="section in sections" :key="section.title" :href="section.href" :aria-current="section.href === '#avalon' ? 'page' : undefined">
          {{ section.title }} <span>{{ section.label }}</span>
        </a>
      </nav>
    </header>
    <section class="hero">
      <div class="intro">
        <p class="label">
          A PERSONAL ARCHIVE
        </p>
        <h1>Capture beauty.<em>See beauty.</em></h1>
        <p class="welcome">
          谢谢你来到我的「阿瓦隆」
        </p>
        <a class="cta" href="/posts">Read Blog <img src="./assets/imgArrowUpRight1.svg" alt=""></a>
      </div>
      <figure>
        <div class="photo">
          <button class="picture" aria-label="放大图片" @click="lightbox?.showModal()">
            <img class="slide" :src="current.src" :alt="current.alt">
            <span class="binder" />
            <span class="photo-title">{{ current.title }}</span>
          </button>
          <div class="dots">
            <button v-for="(item, i) in images" :key="item.title" :aria-label="item.title" :aria-pressed="selected === i" @click="selected = i" />
          </div>
        </div>
        <figcaption>
          <time v-if="stamp">{{ stamp }}</time>
          <button class="caption" :title="current.caption" @click="lightbox?.showModal()">
            {{ current.caption }}
          </button>
          <a href="/gallery" target="_blank" rel="noopener">More <span>更多</span><img src="./assets/imgArrowUpRight.svg" alt=""></a>
        </figcaption>
      </figure>
    </section>
    <section class="collections">
      <a class="card" href="/about">
        <div class="print"><img :src="portrait" alt="窗边的插画"></div>
        <div class="about">
          <h2 class="label">About Me</h2>
          <div>
            <h3>Hello, I’m endlernal.</h3>
            <p>在这里，收起沿途的风景，<br>也收起翻过的书、听过的歌。</p>
          </div>
          <div class="autograph">endlernal <span><img src="./assets/imgArrowUpRight1.svg" alt=""></span></div>
        </div>
      </a>
      <div class="objects">
        <div class="top">
          <a class="reading" href="/garden#books">
            <h2><img src="./assets/imgBookOpen.svg" alt="">Reading now</h2>
            <div class="shelf">
              <span v-for="[name, w, h, bg, fg] in books" :key="name" :style="{ width: `${w * 0.06936}rem`, height: `${h * 0.06936}rem`, backgroundColor: bg, color: fg }">
                <b :class="{ latin: /^[A-Z]/.test(name) }">{{ name }}</b>
              </span>
            </div>
          </a>
          <section class="music">
            <h2><img src="./assets/imgHeadphones.svg" alt="">Listening to</h2>
            <div class="player">
              <a href="/garden#media" class="record" aria-label="音乐笔记">
                <span class="vinyl"><img v-for="i in 15" :key="i" :src="asset(String(8 + i))" alt=""></span>
                <img :src="cover" alt="M01" class="cover">
              </a>
              <div class="track">
                <a href="/garden#media">M01<small>Yuki Kajiura</small></a>
                <div class="controls" title="播放器样式预览，暂无音源">
                  <img src="./assets/imgSkipBack.svg" alt="上一首">
                  <span><img src="./assets/imgPlay.svg" alt="播放"></span>
                  <img src="./assets/imgSkipForward.svg" alt="下一首">
                </div>
                <img src="./assets/img24.svg" class="progress" alt="">
              </div>
            </div>
          </section>
        </div>
        <div class="lower">
          <blockquote>
            <h2><img src="./assets/imgQuote.svg" alt="">Quote</h2>
            来了，爱了，送她一颗星星，走了
          </blockquote>
          <section class="quick">
            <h2><img src="./assets/imgLogIn.svg" alt="">Quick links</h2>
            <div>
              <a v-for="link in links" :key="link.title" :href="link.href" :title="link.href ? link.title : '暂未发布'">
                <img :src="asset(link.icon)" alt="">{{ link.title }}
              </a>
            </div>
          </section>
        </div>
      </div>
    </section>
    <dialog ref="lightbox" @click.self="lightbox?.close()">
      <button aria-label="关闭预览" @click="lightbox?.close()">
        ×
      </button>
      <img :src="current.src" :alt="current.alt">
      <p>{{ current.caption }}</p>
    </dialog>
  </main>
</template>
