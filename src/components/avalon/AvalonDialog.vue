<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

defineProps<{ label: string }>()
defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
onMounted(() => dialog.value?.showModal())
defineExpose({
  close: () => dialog.value?.close(),
})
</script>

<template>
  <dialog
    ref="dialog" :aria-label="label"
    @click.self="dialog?.close()" @close="$emit('close')"
  >
    <div class="sheet">
      <button class="dismiss" autofocus aria-label="关闭" @click="dialog?.close()">
        <i class="i-lucide-x" />
      </button>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  max-width: calc(100% - 32px);
  max-height: calc(100dvh - 40px);
  border: 0;
  border-radius: 18px;
  padding: 0;
  color: var(--blue);
  background: var(--paper);
  box-shadow: 0 24px 100px #15253436;
  font: 15px/1.6 Inter, system-ui, sans-serif;
  overscroll-behavior: contain;
}
dialog::backdrop { background: #18263673; backdrop-filter:blur(5px) }
.sheet { padding: 32px; width: min(384px, 100%) }
.dismiss {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  display: grid;
  place-content: center;
  border-radius: 50%;
  width: 36px;
  height: 36px;
  font-size: 18px;
}
.dismiss:hover { background: var(--wash) }
@media (max-width: 460px) {
  .sheet { padding: 26px 22px }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: unfold .25s var(--ease) }
  dialog[open]::backdrop { animation: veil .2s ease-out }
  @keyframes unfold { from { opacity: 0; transform: translateY(8px) scale(.986) } }
  @keyframes veil { from { opacity: 0 } }
}
</style>
