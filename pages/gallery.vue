<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { ref } from 'vue'
import city from '../src/assets/city.png'

useHead({ title: 'Gallery · endlernal' })
const preview = ref<HTMLDialogElement>()
</script>

<template>
  <div class="prose">
    <h1>Gallery</h1>
    <button class="gallery-image" aria-label="放大照片" @click="preview?.showModal()">
      <img :src="city" alt="从山顶眺望城市天际线">
    </button>
    <p>Visual Diary · Somewhere between here and there, we find ourselves.</p>
    <dialog ref="preview" class="lightbox" aria-label="照片预览" @click="preview?.close()">
      <button aria-label="关闭照片">
        ×
      </button>
      <img :src="city" alt="从山顶眺望城市天际线">
    </dialog>
  </div>
</template>
