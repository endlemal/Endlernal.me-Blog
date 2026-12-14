<template>
  <section id="books" class="reading" lang="en">
    <h2>
      <RouterLink to="/avalon/notes#books"><img src="../../assets/archive/reading.svg" alt="">Reading Now</RouterLink>
    </h2>
    <RouterLink class="excerpt" to="/avalon/notes#books">
      <img src="../../assets/books.png" alt="Books">
      <blockquote>“Do you think, because I am poor, obscure, plain, and little, I am soulless and heartless? You think wrong! — I have as much soul as you, — and full as much heart!”<br>———《Jane Eyre》</blockquote>
    </RouterLink>
  </section>
  <section id="bookmark" class="journal" lang="en">
    <h2>
      <RouterLink to="/posts"><img src="../../assets/archive/journal-book.svg" alt="">Recent Journal</RouterLink>
      <time datetime="2026-11-28">Nov. 28, 2026</time>
    </h2>
    <blockquote>
      The beauty of life<br>lies in the details.<br>————— Unknown
    </blockquote>
  </section>
</template>

<style scoped>
.reading { padding:2rem 2.4rem 1rem }
.excerpt { display:flex; align-items:center; margin-top:1rem; gap:1.5rem }
.excerpt img { flex:none; width:10.4rem; height:10.4rem; border-radius:1.4rem; opacity:.7; box-shadow:var(--paper-shadow); object-fit:cover }
.excerpt blockquote { padding-left:2rem; border-left:1px solid var(--line); font:1.08rem/1.31 BodoniSC,serif; color:var(--ink); text-shadow:var(--paper-shadow) }
.journal { grid-row:2; grid-column:1; padding:2.3rem 2.5rem 1rem }
.journal time { margin-left:0; border-left:1px solid var(--line); padding-left:1.5rem; font:1.3rem/2.4rem Inter,sans-serif; text-transform:none; color:var(--muted) }
.journal blockquote { margin:1rem 0 0 1.6rem; padding:.2rem 0 0 5rem; background:url('../../assets/archive/quotation.svg') 2rem 0 / 1.5rem no-repeat,url('../../assets/archive/quotation-end.svg') 2.9rem 0 / 1.5rem no-repeat; border-left:1px solid var(--line); font:2rem/1.25 Inder,sans-serif; text-shadow:var(--paper-shadow) }
@media (max-width:680px) {
  .excerpt { margin-top:12px }
  .excerpt img { width:30%; height:auto; aspect-ratio:1 }
  .excerpt blockquote { font-size:13px; padding-left:12px }
  .journal { grid-area:auto }
  .journal time { margin-left:auto; font-size:12px; padding-left:8px }
  .journal blockquote { font-size:19px; margin-left:0 }
}
</style>
