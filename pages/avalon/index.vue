<script setup lang="ts">
import portrait from '../../src/assets/archive/portrait.png'
import Bookshelf from '../../src/components/avalon/Bookshelf.vue'
import QuickLinks from '../../src/components/avalon/QuickLinks.vue'
import RecordPlayer from '../../src/components/avalon/RecordPlayer.vue'
import VisualDiary from '../../src/components/avalon/VisualDiary.vue'

definePage({
  meta: { title: 'Avalon', standalone: true },
})
</script>

<template>
  <main class="avalon">
    <section class="hero" aria-label="阿瓦隆">
      <div class="intro" lang="en">
        <p class="label">
          A Personal Archive
        </p>
        <h1>Capture beauty.<em>See beauty.</em></h1>
        <p class="welcome" lang="zh-CN">
          谢谢你来到我的「阿瓦隆」
        </p>
        <RouterLink class="cta" to="/posts">Read Blog <img src="../../design/first-screen/assets/imgArrowUpRight22.svg" alt=""></RouterLink>
      </div>
      <VisualDiary />
    </section>
    <section class="collections" aria-label="名片和随身收藏">
      <RouterLink class="card" to="/about">
        <div class="portrait"><img :src="portrait" alt="窗边的插画" width="1200" height="1706"></div>
        <div class="about">
          <h2 class="label">About Me</h2>
          <div>
            <h3>Hello, I’m endlernal.</h3>
            <p>在这里，收起沿途的风景，<br>也收起翻过的书、听过的歌。</p>
          </div>
          <div class="autograph">endlernal <span><img src="../../design/first-screen/assets/imgArrowUpRight1.svg" alt=""></span></div>
        </div>
      </RouterLink>
      <div class="objects">
        <Bookshelf />
        <RecordPlayer />
        <QuickLinks />
      </div>
    </section>
  </main>
</template>

<style src="../../src/styles/avalon.css"></style>
