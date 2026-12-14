<script setup lang="ts">
defineProps<{ src: string, alt: string, width: number, height: number }>()
</script>

<template>
  <figure :class="{ portrait: width < height, square: width === height }">
    <img :src="src" :alt="alt" :width="width" :height="height" loading="lazy" decoding="async">
    <figcaption v-if="$slots.default">
      <slot />
    </figcaption>
  </figure>
</template>

<style scoped>
figure { margin: 2em auto }
.portrait { max-width: 460px }
.square { max-width: 580px }
img { display: block; width: 100%; height: auto; border-radius: 4px }
figcaption { margin: 12px auto 0; text-align: center; font-size: 14px; color: var(--muted); text-wrap: balance }
</style>
