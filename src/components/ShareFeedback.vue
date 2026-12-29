<script setup lang="ts">
defineProps<{ message: string; manualCopy: string }>()
defineEmits<{ close: [] }>()
</script>
<template>
  <div v-if="message" class="mt-2 rounded-xl bg-bg-elevated px-3 py-1 text-sm text-text-secondary">
    <div class="flex items-center justify-between gap-2">
      <span role="status">{{ message }}</span>
      <button class="size-11 shrink-0 text-xl" aria-label="Đóng thông báo" @click="$emit('close')">
        ×
      </button>
    </div>
    <input
      v-if="manualCopy"
      type="text"
      readonly
      aria-label="Nội dung cần sao chép"
      class="mb-2 w-full rounded-lg border border-border-default bg-white px-2"
      :value="manualCopy"
      @click="($event.target as HTMLInputElement).select()"
      @focus="($event.target as HTMLInputElement).select()"
    />
  </div>
</template>
