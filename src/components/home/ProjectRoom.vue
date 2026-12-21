<script setup lang="ts">
import PixelIcon from './PixelIcon.vue'
import PixelArt from './PixelArt.vue'
import { homepageProjectLinks } from '@/data/homepage'
</script>
<template>
  <section class="projects">
    <div class="studio"><PixelArt art="room" /></div>
    <div class="shelf">
      <h2><PixelIcon name="map" />Dự án của Tú</h2>
      <a
        v-for="(project, i) in homepageProjectLinks"
        :key="project.url"
        :href="project.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>{{ String(i + 1).padStart(2, '0') }}</span>
        <div>
          {{ project.name }}<small>{{ project.description }}</small>
        </div>
        <b aria-hidden="true">↗︎</b>
      </a>
    </div>
  </section>
</template>
<style scoped>
.projects {
  display: grid;
  grid-template-columns: 30% minmax(0, 1fr);
  gap: var(--pad);
}
.studio {
  overflow: hidden;
  border-radius: 12px;
  position: sticky;
  top: 0;
  align-self: start;
  height: min(64dvh, 445px);
  background: var(--color-bg-deep);
}
.studio canvas {
  position: absolute;
  inset: 0;
}
.shelf {
  min-width: 0;
}
h2 {
  margin-bottom: 10px;
}
a {
  display: grid;
  grid-template-columns: 2ch minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  background: white;
  border: 1px solid var(--color-border-default);
  border-radius: 12px;
  margin-top: 8px;
  padding: 12px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
a:hover {
  color: var(--color-accent-coral);
  background: var(--color-bg-deep);
}
small {
  display: block;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-secondary);
  margin-top: 3px;
  line-height: 1.5;
}
@media (max-width: 480px) {
  a {
    padding: 11px;
    gap: 7px;
  }
}
span {
  white-space: nowrap;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-dim);
}
b {
  margin-left: auto;
  color: var(--color-accent-coral);
}
@media (max-width: 610px) {
  .projects {
    grid-template-columns: 1fr;
  }
  .studio {
    position: relative;
    height: 94px;
  }
}
</style>
