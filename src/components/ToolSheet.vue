<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
defineProps<{ label: string }>()
defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal?.())
onBeforeUnmount(() => dialog.value?.close?.())
</script>
<template>
  <dialog
    class="tool-sheet"
    ref="dialog"
    :aria-label="label"
    @cancel.prevent="$emit('close')"
    @click.self="$emit('close')"
  >
    <slot />
  </dialog>
</template>
<style scoped>
.tool-sheet {
  padding: 0;
  margin: auto auto 0;
  background: transparent;
  color: var(--color-text-primary);
  width: 100%;
  max-width: none;
  max-height: 96dvh;
  overflow: hidden;
  border: none;
}
.tool-sheet::backdrop {
  background: #160e3299;
  backdrop-filter: blur(3px);
}
.tool-sheet > :slotted(div) {
  max-height: min(94dvh, 100dvh - env(safe-area-inset-top));
  overflow: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: 18px 18px 0 0;
  background: var(--color-bg-surface);
  padding-bottom: env(safe-area-inset-bottom);
}
.tool-sheet :deep(:is(input, select, textarea)) {
  font-size: 16px;
  min-width: 0;
}
.tool-sheet :deep(.overflow-y-auto),
.tool-sheet :deep(.overflow-auto) {
  overscroll-behavior: contain;
}
.tool-sheet :deep(button[aria-label='Đóng']) {
  min-width: 40px;
  min-height: 40px;
  display: grid;
  place-items: center;
  background: var(--color-bg-deep);
  font-size: 22px;
}
.tool-sheet > :deep(div > div:first-child.border-b) {
  background: linear-gradient(100deg, #f1ebff, white);
  position: sticky;
  top: 0;
  z-index: 2;
  padding-block: 10px;
}
.tool-sheet :deep(h2) {
  font-size: 18px;
  letter-spacing: -0.02em;
}
.tool-sheet :deep(button[aria-label='Đóng']) {
  width: 44px;
  height: 44px;
  line-height: 1;
  background: white;
  border: 1px solid var(--color-border-default);
  color: var(--color-accent-coral);
}
@media (min-width: 700px) {
  .tool-sheet {
    margin: auto;
  }
  .tool-sheet > :slotted(div) {
    border-radius: var(--panel-radius);
    max-height: 90dvh;
  }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] {
    animation: enter 0.14s ease-out;
  }
}
@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
}
</style>
