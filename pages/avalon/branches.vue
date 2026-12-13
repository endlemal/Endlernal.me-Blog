<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { ref } from 'vue'
import Branches from '../../src/components/Branches.vue'

useHead({ title: '枝条 · endlernal' })
const seed = ref(0)
</script>

<template>
  <Branches :key="seed" />
  <div class="prose">
    <h1>在空白处种一棵树</h1>
    <p>每一截枝条都会随机转向。看看这次，哪两条枝杈会最先相遇。</p>
    <button type="button" class="regrow" @click="seed++">
      重新生长 ↻
    </button>
  </div>
</template>
