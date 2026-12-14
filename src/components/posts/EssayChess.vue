<template>
  <svg class="essay-chess" viewBox="0 0 172 124" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="board-ink">
        <stop stop-color="white" />
        <stop offset=".6" stop-color="white" stop-opacity=".85" />
        <stop offset="1" stop-color="white" stop-opacity="0" />
      </radialGradient>
      <mask id="board-fade">
        <rect width="172" height="124" fill="url(#board-ink)" />
      </mask>
      <g id="chess-piece" stroke="currentColor" stroke-width="1.15">
        <circle cx="3" cy="6" r="21" fill="currentColor" opacity=".12" stroke="none" />
        <path fill="var(--paper)" d="M-21 0v4a21 21 0 0 0 42 0V0" />
        <path d="M-21 2a21 21 0 0 0 42 0" stroke-width=".55" />
        <circle r="21" fill="var(--paper)" />
        <circle r="18" stroke-width=".75" />
      </g>
    </defs>
    <g mask="url(#board-fade)" stroke="var(--blue)" opacity=".55" stroke-width=".85">
      <g transform="rotate(-13 86 62)">
        <path d="M10-20v164M48-20v164M86-20v164M124-20v164M162-20v164M-16 5h206M-16 43h206M-16 81h206M-16 119h206" />
        <path d="M86 5l76 76m0-76L86 81" />
        <path stroke-width="1.4" d="M40 40h5v-5m6 0v5h5m0 6h-5v5m-6 0v-5h-5" />
      </g>
    </g>
    <g transform="translate(119 35) rotate(11)" color="var(--caption)">
      <use href="#chess-piece" />
      <text x="0" y="8" text-anchor="middle" fill="currentColor">卒</text>
    </g>
    <g transform="translate(53 89) rotate(-13)" color="var(--seal)">
      <use href="#chess-piece" />
      <text x="0" y="8" text-anchor="middle" fill="currentColor">馬</text>
    </g>
  </svg>
</template>

<style scoped>
.essay-chess { position: absolute; top: var(--head-inset); right: var(--gutter); width: var(--board); pointer-events: none }
text { font: 700 24px "Essay Song", serif }
</style>
