<script setup lang="ts">
import PostList from '../src/components/PostList.vue'
</script>

# endlernal

Hey，欢迎来到我的个人主页。

我喜欢写代码，也喜欢拍照。在电脑前折腾工具和服务器，出门时留意一扇窗、一片云，或是一条路在不同时间的样子。

这里收着我的 <RouterLink to="/posts"><i class="i-lucide-notebook-pen" /> 博客</RouterLink>、<RouterLink to="/avalon"><i class="i-lucide-sprout" /> 数字花园</RouterLink> 和 <RouterLink to="/gallery"><i class="i-lucide-camera" /> 摄影</RouterLink>。写成篇的文字放进博客，随手记下、还会再改的想法，留在花园里。

最近在搭这个小站，用 <a href="https://vuejs.org/"><i class="i-lucide-code-xml" /> Vue</a> 写页面，用 Markdown 保存文字。关于它的设计和实现，记在了 <RouterLink to="/projects">项目页</RouterLink>。

---

## 最近更新

<PostList :limit="3" />

<RouterLink class="entry" to="/avalon/notes">一次写作，从一张便笺开始 <time>Avalon</time></RouterLink>

---

<RouterLink to="/about">关于我</RouterLink>
