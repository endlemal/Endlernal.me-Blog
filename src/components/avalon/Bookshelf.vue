<script setup lang="ts">
import { onKeyStroke } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'
import { bookshelf, quote } from '../../data/avalon'

const selected = ref(-1)
const book = computed(() => bookshelf[selected.value])
const spines = useTemplateRef<HTMLButtonElement[]>('spines')

function move(index: number) {
  const next = (index + bookshelf.length) % bookshelf.length
  spines.value?.[next].focus()
  if (book.value)
    selected.value = next
}

function closeNote() {
  spines.value?.[selected.value]?.focus()
  selected.value = -1
}

onKeyStroke('Escape', (event) => {
  if (book.value && !event.repeat && !event.defaultPrevented && !document.querySelector('dialog[open]'))
    closeNote()
})
</script>

<template>
  <section id="books" class="reading" aria-label="在读书架">
    <h2>
      <RouterLink to="/avalon/notes#books"><img src="../../../design/first-screen/assets/imgBookOpen.svg" alt="">Reading Now</RouterLink>
    </h2>
    <div class="shelf">
      <button
        v-for="(item, i) in bookshelf" :key="item.title" ref="spines"
        :aria-pressed="selected === i" aria-controls="bookmark"
        :aria-label="`${item.spine || ''}《${item.title}》书签`"
        :style="{
          width: `${item.width * 0.06936}em`,
          height: `${item.height * 0.06936}em`,
          color: item.ink,
          backgroundColor: item.paper,
        }"
        @click="selected = selected === i ? -1 : i"
        @keydown.left.prevent="move(i - 1)" @keydown.right.prevent="move(i + 1)"
      >
        <span :class="{ latin: item.spine }">{{ item.spine || item.title }}</span>
      </button>
    </div>
  </section>
  <section id="bookmark" :class="{ opened: book }" aria-label="书签与摘句">
    <h2>
      <template v-if="book">
        <i class="i-lucide-bookmark" />Bookmark
      </template>
      <template v-else>
        <img src="../../../design/first-screen/assets/imgQuote.svg" alt="">Quote
      </template>
    </h2>
    <div aria-live="polite" aria-atomic="true">
      <div v-if="book" :key="book.title" class="note">
        <h3>{{ book.title }}<span>{{ book.author }}</span></h3>
        <p>{{ book.note }}</p>
      </div>
      <blockquote v-else>
        {{ quote }}
      </blockquote>
    </div>
    <button v-if="book" aria-label="合上书签，显示摘句" @click="closeNote">
      <i class="i-lucide-x" />
    </button>
  </section>
</template>

<style scoped>
.reading { grid-column: 1; display: flex; flex-direction: column; justify-content: space-between }
.shelf {
  font-size: 1rem;
  width: 24.2em;
  height: 12.6em;
  position: relative;
  display: flex;
  align-items: flex-end;
  padding: 0 0 1.85em 2.428em;
  gap: .139em;
}
.shelf::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    url('../../../design/first-screen/assets/img8.svg') .832em .416em / .832em no-repeat,
    url('../../../design/first-screen/assets/img8.svg') 22.54em .416em / .832em no-repeat,
    linear-gradient(#ab987f,#ab987f) 1.18em .7em / .1em 10.3em no-repeat,
    linear-gradient(#ab987f,#ab987f) 22.9em .7em / .1em 10.3em no-repeat;
}
.shelf::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 1.1em;
  height: .76em;
  border-radius: .2em;
  background: #956f50;
  border-top: .28em solid #c39b72;
  box-sizing: border-box;
  box-shadow: 0 .4em .6em #241d173b;
}
.shelf button {
  display: grid;
  place-items: center;
  border-radius: .2em;
  position: relative;
  box-shadow: inset .2em 0 #fff3, inset -.2em 0 #0001;
}
.shelf button::before { content: ''; position: absolute; inset: .56em .3em; border-block: .07em solid; opacity: .7 }
.shelf span { writing-mode: vertical-rl; font: 500 max(9px,.9em)/1 Inter,sans-serif; letter-spacing: .07em }
.shelf .latin { transform: rotate(180deg); font-size: max(8px,.85em); letter-spacing: .1em }
.shelf button:is([aria-pressed=true],:focus-visible) {
  z-index: 1;
  transform: translateY(-1.2em) rotate(-3deg);
  box-shadow: inset .2em 0 #fff3, inset -.2em 0 #0001, 2px 5px 6px #241d1738;
}
.shelf button::after { content: ''; position: absolute; inset: 0 0 -1.2em }
@media (hover:hover) {
  .shelf button[aria-pressed=false]:hover { transform: translateY(-.7em); filter: brightness(1.08) }
}
#bookmark {
  grid-column: 1 / 3;
  grid-row: 2;
  display: grid;
  place-items: center;
  text-align: center;
  position: relative;
  border: 1px solid #9f978aa6;
  margin-top: 1.3rem;
  height: 10.7rem;
  width: 47.1rem;
  border-radius: 1.2rem;
  color: var(--caption);
}
#bookmark h2 {
  position: absolute;
  top: -1.32rem;
  left: 2rem;
  background: var(--paper);
  min-width: 11.2rem;
  padding-inline: 1.4rem;
  justify-content: center;
}
#bookmark button { position: absolute; right: .3rem; top: .3rem; width: 32px; height: 32px; border-radius: 50% }
#bookmark button:hover { background: var(--wash) }
blockquote { font: 2.8rem/1.6 Wenkai, serif; letter-spacing: .08rem }
.note { padding: .6rem 1.8rem 0 }
.note h3 { font: 600 max(14px,1.8rem)/1.45 var(--song); letter-spacing: .04rem }
.note span { font: 400 max(12px,1.3rem) Inter, sans-serif; margin-left: 1em; color: var(--muted) }
.note p { font: max(13px,1.6rem)/1.6 var(--song); margin-top: .65rem }
@media (prefers-reduced-motion: no-preference) {
  .shelf button { transition: transform .32s var(--ease), box-shadow .3s }
  .note, blockquote { animation: turn .32s var(--ease) }
  @keyframes turn { from { opacity: 0; transform: translateY(5px) } }
}
@media (max-width: 680px) {
  .reading { align-items: center; gap: 1.2rem }
  .shelf { font-size: min(3.6vw, 13px) }
  #bookmark { width: 100%; min-height: 104px; height: auto; padding: 12px 0; margin-top: -6px }
  #bookmark h2 { top: -13px }
  blockquote { font-size: min(5.15vw, 25px) }
  .note { padding: 3px 24px 0 }
  .note p { font-size: 14px; text-wrap: balance }
  .note h3 { font-size: 16px }
}
</style>
