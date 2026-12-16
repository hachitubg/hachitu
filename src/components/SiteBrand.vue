<script setup lang="ts">
import site from '@/data/site.json'
defineProps<{ compact?: boolean }>()
</script>
<template>
  <RouterLink
    to="/"
    class="site-brand"
    :aria-label="site.name + ' · ' + site.tagline + ' · Trang chủ'"
  >
    <img src="/favicon.svg?v=ct" alt="" :width="compact ? 26 : 36" :height="compact ? 26 : 36" />
    <span
      >{{ site.name }}<small v-if="!compact">{{ site.tagline }}</small></span
    >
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
.site-brand small {
  display: block;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--color-text-secondary);
}
.site-brand:hover {
  color: var(--color-accent-coral);
}
</style>
