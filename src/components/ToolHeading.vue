<script setup lang="ts">
import SiteBrand from './SiteBrand.vue'
import PixelIcon from './home/PixelIcon.vue'
defineProps<{ icon: string; title: string; description: string }>()
</script>
<template>
  <header class="tool-heading">
    <nav aria-label="Điều hướng ứng dụng">
      <SiteBrand compact />
      <RouterLink to="/?room=arcade"><PixelIcon name="pad" />Ứng dụng</RouterLink>
    </nav>
    <div class="heading-line">
      <PixelIcon :name="icon" />
      <h1>{{ title }}</h1>
    </div>
    <p>{{ description }}</p>
  </header>
</template>
<style scoped>
.tool-heading {
  margin-bottom: 24px;
}
nav,
.heading-line,
a {
  display: flex;
  align-items: center;
  gap: 12px;
}
nav {
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border-default);
}
a {
  --size: 21px;
  color: var(--color-accent-coral);
  font-size: 14px;
  font-weight: 600;
  gap: 8px;
  min-height: 44px;
}
a:hover {
  text-decoration: underline;
}
h1 {
  font-size: clamp(23px, 4vw, 30px);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.035em;
}
p {
  margin-top: 10px;
  color: var(--color-text-secondary);
  font-size: 15px;
  line-height: 1.6;
}
nav > a:last-child {
  padding: 0 12px;
  border-radius: 12px;
  background: var(--color-bg-deep);
}
.heading-line {
  --size: 32px;
}
@media (max-width: 360px) {
  nav {
    gap: 4px;
  }
  nav > a:last-child {
    padding: 0 7px;
    font-size: 13px;
  }
  .heading-line {
    gap: 8px;
    --size: 26px;
  }
  h1 {
    font-size: 21px;
  }
}
</style>
