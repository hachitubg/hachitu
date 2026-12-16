<script setup lang="ts">
import { homepageProjectLinks } from '@/data/homepage'
</script>
<template>
  <section class="projects">
    <div class="studio" aria-hidden="true" />
    <div class="shelf">
      <h2>Dự án của Tú</h2>
      <a
        v-for="(project, i) in homepageProjectLinks"
        :key="project.url"
        :href="project.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>{{ String(i + 1).padStart(2, '0') }}</span
        >{{ project.name }}<b aria-hidden="true">↗</b>
      </a>
    </div>
  </section>
</template>
<style scoped>
.projects {
  display: grid;
  grid-template-columns: 44% 56%;
  background: linear-gradient(135deg, #472439, #22152e);
}
.studio {
  background:
    linear-gradient(90deg, transparent 90%, #30182a77),
    url(/world/room.webp) center/cover;
}
.shelf {
  display: grid;
  gap: 8px;
  padding: 30px 8%;
}
h2 {
  font-size: clamp(22px, 3vw, 28px);
  margin-bottom: 8px;
}
a {
  display: flex;
  align-items: center;
  gap: 14px;
  border-radius: 8px;
  border: 1px solid #855043;
  background: #20132d;
  box-shadow: 0 3px #170e22;
  font-weight: 700;
  padding: 11px 14px;
}
a:hover {
  background: #4f2543;
  border-color: #ffbc65;
}
span {
  font: bold 15px monospace;
  color: #e79967;
}
b {
  margin-left: auto;
  color: #ffd37d;
}
@media (max-width: 660px) {
  .projects {
    display: block;
  }
  .studio {
    height: clamp(82px, 19dvh, 158px);
    background-position: 50% 62%;
  }
  .shelf {
    padding: 14px 5% 20px;
  }
  a {
    padding: 9px 12px;
    font-size: 14px;
  }
  h2 {
    margin-bottom: 2px;
  }
}
</style>
