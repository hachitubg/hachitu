<script setup lang="ts">
import site from '@/data/site.json'
defineProps<{ compact?: boolean; iconOnly?: boolean }>()
</script>
<template>
  <RouterLink
    to="/"
    class="site-brand"
    :class="{ 'icon-only': iconOnly }"
    title="Trang chủ HACHITU"
    :aria-label="site.name + ' · Trang chủ'"
  >
    <img src="/favicon.svg?v=ct" alt="" :width="compact ? 34 : 36" :height="compact ? 34 : 36" />
    <span v-if="!iconOnly">{{ site.name }}</span>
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
