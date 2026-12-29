<script setup lang="ts">
import site from '@/data/site.json'
defineProps<{ compact?: boolean; iconOnly?: boolean; arcade?: boolean; gridIcon?: boolean }>()
</script>
<template>
  <RouterLink
    :to="arcade ? '/?room=arcade' : '/'"
    class="site-brand"
    :class="{ 'icon-only': iconOnly }"
    :title="arcade ? 'Kho ứng dụng' : 'Trang chủ HACHITU'"
    :aria-label="arcade ? 'Kho ứng dụng' : site.name + ' · Trang chủ'"
  >
    <svg v-if="arcade" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="11" fill="#eee8fc" />
      <path
        v-if="gridIcon"
        fill="#633eb0"
        d="M9 9h6v6H9z M19 9h6v6h-6z M9 19h6v6H9z M19 19h6v6h-6z"
      />
      <path
        v-else
        stroke="#633eb0"
        d="M19 10l-7 7 7 7 M12 17h13"
        stroke-width="2.5"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      /></svg
    ><img
      v-else
      src="/favicon.svg?v=ct"
      alt=""
      :width="compact ? 34 : 36"
      :height="compact ? 34 : 36"
    />
    <span v-if="!iconOnly">{{ arcade ? 'Ứng dụng' : site.name }}</span>
  </RouterLink>
</template>
<style scoped>
.site-brand {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  gap: 9px;
  color: var(--color-text-primary);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.025em;
}

.site-brand:hover {
  color: var(--color-accent-coral);
}
.site-brand.icon-only {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  flex: none;
}
.site-brand img {
  flex: none;
  border-radius: 10px;
}
.site-brand:hover img {
  box-shadow: 0 0 0 3px #af93eb66;
}
</style>
