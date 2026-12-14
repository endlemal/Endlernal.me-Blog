<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { computed } from 'vue'
import { slideDecks } from '../../src/data/slides'

useHead({ title: '幻灯片 · endlernal' })

const sorted = computed(() =>
  [...slideDecks].sort((a, b) => b.date.localeCompare(a.date)),
)

const totalPages = computed(() =>
  sorted.value.reduce((sum, item) => sum + item.pages, 0),
)

function yearOf(index: number) {
  return sorted.value[index]?.date.slice(0, 4)
}
</script>

<template>
  <section class="slides-page" aria-label="演示文稿列表">
    <header class="slides-head">
      <h1>幻灯片</h1>
      <p class="slides-lead">
        用 Slidev 整理的专题演讲与图文演示，内置动态背景与交互动画，点击即可全屏播放。
      </p>
      <p class="slides-summary">
        共 {{ sorted.length }} 份演示 · {{ totalPages }} 页
      </p>
    </header>

    <div class="slides-list">
      <template v-for="(deck, i) in sorted" :key="deck.slug">
        <h2 v-if="yearOf(i - 1) !== yearOf(i)" class="year">
          {{ yearOf(i) }}
        </h2>

        <article class="slide-card">
          <a
            class="slide-cover"
            :href="deck.href"
            target="_blank"
            rel="noopener"
            :aria-label="`播放演示文稿：${deck.title}`"
          >
            <img :src="deck.cover" :alt="deck.coverAlt" loading="lazy" decoding="async">
            <span class="slide-badge">{{ deck.pages }} 页</span>
            <span class="slide-play" aria-hidden="true">
              <i class="i-lucide-play" />
            </span>
          </a>

          <div class="slide-body">
            <div class="slide-meta">
              <time :datetime="deck.date">{{ deck.date }}</time>
              <span class="dot" aria-hidden="true" />
              <span>{{ deck.pages }} 页 · {{ deck.duration }}</span>
              <span class="dot" aria-hidden="true" />
              <span>{{ deck.format }}</span>
            </div>

            <h3 class="slide-title">
              <a :href="deck.href" target="_blank" rel="noopener">
                {{ deck.title }}
              </a>
            </h3>

            <p class="slide-subtitle">
              {{ deck.subtitle }}
            </p>

            <ul class="slide-tags" aria-label="主题标签">
              <li v-for="tag in deck.tags" :key="tag">
                {{ tag }}
              </li>
            </ul>

            <div class="slide-actions">
              <a class="action-primary" :href="deck.href" target="_blank" rel="noopener">
                <i class="i-lucide-presentation" aria-hidden="true" />
                开始演示 ↗
              </a>
              <a class="action-secondary" :href="deck.overviewHref" target="_blank" rel="noopener">
                总览视图
              </a>
              <a class="action-secondary" :href="deck.presenterHref" target="_blank" rel="noopener">
                演讲者模式
              </a>
            </div>
          </div>
        </article>
      </template>
    </div>
  </section>
</template>

<style scoped>
.slides-page {
  width: 100%;
}

.slides-head h1 {
  margin-bottom: 12px;
}

.slides-lead {
  margin: 0;
  color: var(--caption);
  font-size: 16px;
  line-height: 1.7;
}

.slides-summary {
  margin: 10px 0 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  color: var(--muted);
}

.slides-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 8px;
}

.slides-list .year {
  margin: 0.45em 0 0.1em;
}

.slide-card {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: 22px;
  padding: 18px;
  border-radius: 14px;
  background: var(--panel);
  border: 1px solid color-mix(in srgb, var(--line) 65%, transparent);
  transition: border-color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
}

.slide-card:hover {
  border-color: color-mix(in srgb, var(--blue) 55%, var(--line));
  box-shadow: 0 10px 28px color-mix(in srgb, var(--ink) 7%, transparent);
}

.slide-cover {
  position: relative;
  display: block;
  align-self: start;
  aspect-ratio: 16 / 9;
  border-radius: 10px;
  overflow: hidden;
  background: #0a1018;
  border: 1px solid color-mix(in srgb, var(--line) 45%, transparent);
}

.slide-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.slide-card:hover .slide-cover img {
  transform: scale(1.035);
}

.slide-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #0a1018cc;
  color: #f4f1ef;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  line-height: 1.5;
  backdrop-filter: blur(6px);
}

.slide-play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #0a10184d;
  color: #f4f1ef;
  font-size: 26px;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.slide-cover:is(:hover, :focus-visible) .slide-play {
  opacity: 1;
}

.slide-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.slide-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--muted);
}

.slide-meta time {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
}

.slide-meta .dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.65;
}

.slide-title {
  margin: 6px 0 0;
  font-size: 20px;
  line-height: 1.35;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--ink);
}

.slide-title a {
  transition: color 0.2s ease;
}

.slide-title a:is(:hover, :focus-visible) {
  color: var(--blue);
}

.slide-subtitle {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--caption);
}

.slide-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}

.slide-tags li {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  border: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
}

.slide-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--line) 40%, transparent);
  font-size: 13px;
}

.action-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 13px;
  border-radius: 8px;
  background: var(--button);
  color: #f4f1ef;
  font-weight: 550;
  transition: background 0.2s ease;
}

.action-primary:is(:hover, :focus-visible) {
  background: var(--button-hover);
}

.action-secondary {
  color: var(--muted);
  border-bottom: 1px solid transparent;
  transition: color 0.2s ease, border-color 0.2s ease;
}

.action-secondary:is(:hover, :focus-visible) {
  color: var(--ink);
  border-color: var(--line);
}

@media (prefers-reduced-motion: no-preference) {
  .slide-card {
    animation: slide-arrive 0.55s backwards;
  }

  .slide-card:hover {
    transform: translateY(-2px);
  }

  @keyframes slide-arrive {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
}

@media (max-width: 680px) {
  .slide-card {
    grid-template-columns: 1fr;
    gap: 14px;
    padding: 14px;
  }

  .slide-title {
    font-size: 18px;
  }
}
</style>
