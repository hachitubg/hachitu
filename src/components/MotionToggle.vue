<script setup lang="ts">
import { useMotion } from '@/composables/useMotion'
const { systemReduced, enabled } = useMotion()
</script>
<template>
  <button
    v-if="systemReduced"
    type="button"
    class="motion-toggle"
    :aria-pressed="enabled"
    aria-label="Hiệu ứng chuyển động"
    :title="
      enabled
        ? 'Dùng lại chế độ giảm chuyển động của thiết bị'
        : 'Thiết bị đang giảm chuyển động. Bật hiệu ứng cho trang chủ và Random.'
    "
    @click="enabled = !enabled"
  >
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
      <path v-if="enabled" d="M4 3h4v14H4zm8 0h4v14h-4z" />
      <path v-else d="M5 2l13 8-13 8z" />
    </svg>
    {{ enabled ? 'Tắt hiệu ứng' : 'Bật hiệu ứng' }}
  </button>
</template>
<style scoped>
.motion-toggle,
.random header button.motion-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  padding: 6px 10px;
  width: auto;
  height: 38px;
  font-size: 13px;
  font-weight: 700;
  background: #fff6d9;
  color: #392649;
  border: 1px solid #e2b467;
  border-radius: 16px;
  box-shadow: 0 2px #45296155;
  cursor: pointer;
}
.motion-toggle svg,
.random header button.motion-toggle svg {
  width: 14px;
  height: 14px;
}
.yard .motion-toggle {
  position: absolute;
  bottom: max(12px, env(safe-area-inset-bottom));
  left: max(12px, env(safe-area-inset-left));
}
@media (max-width: 520px) {
  .random header button.motion-toggle {
    height: 32px;
    min-height: 32px;
    font-size: 12px;
    padding: 2px 7px;
  }
}
</style>
