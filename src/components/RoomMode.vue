<script setup lang="ts">
const mode = defineModel<'create' | 'join'>({ required: true })
defineProps<{ disabled?: boolean }>()
</script>
<template>
  <div class="room-mode" role="group" aria-label="Cách tham gia">
    <button
      v-for="key in ['join', 'create'] as const"
      :key="key"
      type="button"
      :disabled="disabled"
      :aria-pressed="mode === key"
      @click="mode = key"
    >
      {{ key === 'join' ? 'Vào phòng' : 'Tạo phòng' }}
    </button>
  </div>
</template>
<style scoped>
.room-mode {
  display: flex;
  padding: 4px;
  gap: 4px;
  background: var(--color-bg-deep);
  border-radius: 14px;
}
.room-mode button {
  min-height: 44px;
  flex: 1;
  min-width: 0;
  font-weight: 600;
  font-size: 14px;
  padding: 6px;
  border: 1px solid transparent;
  color: var(--color-text-secondary);
  background: transparent;
}
.room-mode button[aria-pressed='true'] {
  border-color: var(--color-border-default);
  color: var(--color-accent-coral);
  background: white;
  box-shadow: 0 2px 5px #261e3912;
}
</style>
