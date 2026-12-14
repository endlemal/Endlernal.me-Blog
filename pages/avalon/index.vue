<script setup lang="ts">
import portrait from '../../src/assets/archive/portrait.png'
import Bookshelf from '../../src/components/avalon/Bookshelf.vue'
import FloatingPlayer from '../../src/components/avalon/FloatingPlayer.vue'
import LinshengProfile from '../../src/components/avalon/LinshengProfile.vue'
import LinshengReading from '../../src/components/avalon/LinshengReading.vue'
import ListeningRoom from '../../src/components/avalon/ListeningRoom.vue'
import MusicProfile from '../../src/components/avalon/MusicProfile.vue'
import PhotoHero from '../../src/components/avalon/PhotoHero.vue'
import QuickLinks from '../../src/components/avalon/QuickLinks.vue'
import RecordPlayer from '../../src/components/avalon/RecordPlayer.vue'
import RecordWall from '../../src/components/avalon/RecordWall.vue'
import VisualDiary from '../../src/components/avalon/VisualDiary.vue'

defineProps<{ linsheng: boolean }>()

definePage({
  meta: { title: 'Avalon', standalone: true },
})
</script>

<template>
  <main class="garden" :aria-label="linsheng ? '林笙布局' : 'avalon布局'">
    <template v-if="!linsheng">
      <PhotoHero />
      <ListeningRoom>
        <section aria-label="网易云音乐主页">
          <MusicProfile />
        </section>
        <section aria-label="唱片墙">
          <RecordWall />
        </section>
      </ListeningRoom>
      <FloatingPlayer />
    </template>
    <div class="avalon" :class="{ linsheng }">
      <section class="hero" aria-label="阿瓦隆">
        <div class="intro" lang="en">
          <p class="label">
            A Personal Archive
          </p>
          <component :is="linsheng ? 'h1' : 'p'" class="motto">
            Capture beauty.<em>See beauty.</em>
          </component>
          <p class="welcome" :lang="linsheng ? 'en' : 'zh-CN'">
            {{ linsheng ? 'A collection of thoughts, images, and things worth remembering.' : '谢谢你来到我的「阿瓦隆」' }}
          </p>
          <RouterLink class="cta" to="/posts">Read Blog <img src="../../design/first-screen/assets/imgArrowUpRight22.svg" alt=""></RouterLink>
        </div>
        <VisualDiary :linsheng="linsheng" />
      </section>
      <section class="collections" aria-label="名片和随身收藏">
        <LinshengProfile v-if="linsheng" />
        <RouterLink v-else class="card" to="/about">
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
          <LinshengReading v-if="linsheng" />
          <Bookshelf v-else />
          <RecordPlayer />
          <QuickLinks :linsheng="linsheng" />
        </div>
      </section>
    </div>
  </main>
</template>

<style src="../../src/styles/avalon.css"></style>

<style src="../../src/styles/linsheng.css"></style>
