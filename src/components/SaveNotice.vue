<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { onBeforeRouteLeave } from 'vue-router'

const props = defineProps<{ message: string; retry?: () => void }>()
useEventListener(window, 'beforeunload', (event) => {
  if (props.retry) event.preventDefault()
})
onBeforeRouteLeave(() => !props.retry || confirm('Có thay đổi chưa lưu. Bạn vẫn muốn rời trang?'))
</script>

<template>
  <div role="alert" class="save-notice">
    <span>{{ message }}</span>
    <button v-if="retry" type="button" @click="retry">Lưu lại</button>
  </div>
</template>

<style scoped>
.save-notice {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  z-index: 35;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 6px 12px;
  background: #fff2d1;
  color: #703208;
  font-size: 14px;
  line-height: 1.4;
  border-bottom: 1px solid #edc879;
}
button {
  min-height: 44px;
  padding: 0 12px;
  background: white;
  border: 1px solid #edc879;
  font-weight: 600;
  flex: none;
}
</style>
