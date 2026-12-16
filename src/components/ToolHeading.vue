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
  margin-bottom: 18px;
}
a {
  --size: 21px;
  color: var(--color-accent-coral);
  font-size: 14px;
  font-weight: 600;
  gap: 8px;
  min-height: 40px;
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
</style>
