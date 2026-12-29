<script setup lang="ts">
import ProjectIcon from './ProjectIcon.vue'
import { homepageProjectLinks } from '@/data/homepage'
</script>
<template>
  <section class="projects">
    <header>
      <img src="/world/room.webp" alt="" width="783" height="698" />
      <div class="brand" aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
          <path d="M6 0h3v4h2v2h4v3h-4v2H9v4H6v-4H4V9H0V6h4V4h2Z" />
        </svg>
        HACHITU
      </div>
      <h2>Dự án của Tú</h2>
    </header>
    <ol class="shelf" role="list">
      <li v-for="(project, i) in homepageProjectLinks" :key="project.url">
        <a :href="project.url" target="_blank" rel="noopener noreferrer">
          <ProjectIcon :icon="project.icon" />
          <strong>{{ project.name }}</strong>
          <span class="position" aria-hidden="true"
            >{{ String(i + 1).padStart(2, '0') }}
            <svg
              class="arrow"
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M4.5 15.5 15.5 4.5M6 4.5h9.5V14" /></svg
          ></span>
          <small>{{ project.description }}</small>
          <span class="sr-only">Mở trong thẻ mới</span>
        </a>
      </li>
    </ol>
  </section>
</template>
<style scoped>
.projects {
  display: flex;
  flex-direction: column;
  --gutter: clamp(16px, 2vw, 24px);
}
header {
  position: relative;
  isolation: isolate;
  flex: none;
  overflow: hidden;
  padding: 18px 62px 18px calc(var(--gutter) + 6px);
  min-height: clamp(102px, 16dvh, 138px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  color: white;
  background: linear-gradient(110deg, #25183f, #49316e 40%, #823f6c);
}
header img {
  position: absolute;
  right: 0;
  top: 0;
  width: 45%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 58%;
  mask-image: linear-gradient(90deg, transparent, black 42%);
  z-index: -1;
}
header::before,
header::after {
  content: '';
  position: absolute;
  z-index: -1;
  left: 35%;
  top: 20%;
  width: 3px;
  height: 3px;
  background: #ffd894;
  box-shadow:
    53px 40px #ffdab0,
    140px 9px #ffcc87,
    197px 60px #fff6bb,
    3px 70px #ffc3c9,
    115px 66px #b790e5,
    -66px 14px #d29ed8,
    248px 13px #ffe2b4;
}
header::after {
  top: 43%;
  left: 43%;
  width: 4px;
  height: 4px;
  color: #ffd894;
  box-shadow:
    0 0 0 2px,
    0 -5px,
    0 5px,
    5px 0,
    -5px 0;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: #ffda94;
}
.shelf {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #bfb2da transparent;
  scroll-padding-block: 8px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
  padding: var(--gutter);
}
li {
  min-width: 0;
}
a {
  display: grid;
  grid-template-columns: auto 1fr auto;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: 15px;
  row-gap: 4px;
  align-content: center;
  height: 100%;
  background: white;
  border-radius: 16px;
  border: 1px solid #e0dced;
  box-shadow: 0 3px 0 #3924540c;
  padding: 13px 18px;
  overflow-wrap: anywhere;
  -webkit-tap-highlight-color: transparent;
}
a > .illustration {
  grid-row: 1/3;
}
strong {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.02em;
}
small {
  grid-column: 2/-1;
  align-self: start;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-secondary);
  line-height: 1.45;
  max-inline-size: 37ch;
  text-wrap: balance;
}
.position {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  color: #746888;
}
.arrow {
  width: 19px;
  height: 19px;
  color: #826ba8;
}
@media (prefers-reduced-motion: no-preference) {
  a,
  .arrow {
    transition:
      transform 0.16s,
      box-shadow 0.16s,
      border-color 0.16s,
      background-color 0.16s;
  }
}
@media (hover: hover) {
  a:hover {
    color: #5d369e;
    border-color: #b49cd9;
    box-shadow: 0 5px 14px #6240ae18;
    transform: translateY(-2px);
  }
  a:hover .arrow {
    transform: translate(2px, -2px);
    color: #663ba0;
  }
}
a:active {
  background: #f1eafc;
}
@media (min-width: 740px) and (max-width: 929px), (min-width: 740px) and (max-height: 762px) {
  .shelf {
    gap: 10px;
    padding: 14px;
  }
  a {
    padding: 10px 12px;
    column-gap: 10px;
    row-gap: 4px;
    --project-icon: 40px;
  }
  strong {
    font-size: 15px;
  }
  small {
    font-size: 13.5px;
  }
}
@media (max-width: 739px) {
  header {
    min-height: clamp(84px, 12dvh, 108px);
    padding: 12px 54px 12px 18px;
    gap: 3px;
  }
  header::before,
  header::after {
    display: none;
  }
  .brand {
    font-size: 10px;
    gap: 6px;
  }
  header img {
    width: 66%;
    object-position: 50% 53%;
    mask-image: linear-gradient(90deg, transparent 10%, black 47%);
  }
  .shelf {
    display: block;
    padding: 0 16px;
    background: white;
  }
  li + li {
    border-top: 1px solid #e8e3f2;
  }
  a {
    --project-icon: 42px;
    padding: 13px 0;
    border: 0;
    box-shadow: none;
    border-radius: 0;
    gap: 3px 12px;
  }
  a:focus-visible {
    outline-offset: -3px;
  }
  strong {
    font-size: 15.5px;
  }
  small {
    font-size: 13.5px;
    max-inline-size: none;
    text-wrap: pretty;
  }
  .position {
    gap: 5px;
  }
  .arrow {
    width: 17px;
    height: 17px;
  }
}
@media (max-width: 374px) {
  .shelf {
    padding-inline: 12px;
  }
  a {
    --project-icon: 36px;
    padding: 11px 0;
    column-gap: 9px;
  }
  header img {
    width: 59%;
  }
}
@media (min-width: 740px) and (max-height: 670px) {
  header {
    min-height: 84px;
    padding-block: 10px;
  }
  a {
    padding-block: 7px;
    row-gap: 2px;
  }
  .shelf {
    gap: 8px 10px;
  }
}
@media (max-height: 500px) {
  header {
    min-height: 60px;
    padding-block: 10px;
  }
  .brand {
    display: none;
  }
}
</style>
