<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ name: string; color?: string }>()
// Each glyph uses a 16×16 grid with a base, shadow and highlight layer.
const tiles: Record<string, [string, string, string, string]> = {
  cards: [
    '#ff93ab',
    'M1 3h4V1h10v12h-4v2H1Z',
    'M3 5h2v8h5v1H2V5zm4 0h2v1h1V5h2v3h-1v1h-1v1H9V9H8V8H7Z',
    'M6 2h8v1H6Z',
  ],
  clock: [
    '#ffcb76',
    'M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2Z',
    'M7 4h2v4h3v2H7Z',
    'M5 2h6v1H5z',
  ],
  music: [
    '#bb92ff',
    'M6 3h4V2h5v10h-1v1h-4v-1H9v-2h1V9h3V5L8 6v8H7v1H3v-1H2v-2h1v-1h3Z',
    'M3 13h4v1H3zm7-2h4v1h-4z',
    'M7 3h6v1H7z',
  ],
  pad: [
    '#98edff',
    'M3 3h10v1h1v2h1v7h-3v-1h-1v-2H5v2H4v1H1V6h1V4h1z',
    'M1 10h2v2h1v1H1zm11 1h3v2h-3zM4 5h1v1h1v1H5v1H4V7H3V6h1zm6 2h2v2h-2zm2-2h1v1h-1z',
    'M3 3h10v1H3zm4 4h2v1H7z',
  ],
  wolf: [
    '#b095ff',
    'M1 1h2v1h1v1h2v1h4V3h2V2h1V1h2v9h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H1Z',
    'M2 3h1v1h1v2H2zm10 1h1V3h1v3h-2zM3 7h3v2H4V8H3zm7 0h3v1h-1v1h-2zm-4 5h4v2H6z',
    'M2 9h2v1h2v1h4v-1h2V9h2v1h-1v2h-3v1H9v-1H7v1H6v-1H3v-2H2Z',
  ],
  camera: [
    '#ff799c',
    'M1 4h4V2h6v2h4v9H1Z',
    'M1 11h14v2H1zM5 6h1V5h4v1h1v4h-1v1H6v-1H5Z',
    'M2 5h2v1H2zm5 1h2v1H7v2H6V7h1zm5-1h2v1h-2z',
  ],
  chat: [
    '#64f2c7',
    'M2 2h12v1h1v8h-1v1H7v1H5v1H3v-2H2v-1H1V3h1Z',
    'M3 10h11v1H3zM4 6h2v2H4zm3 0h2v2H7zm3 0h2v2h-2z',
    'M3 3h9v1H3z',
  ],
  score: ['#72caff', 'M1 3h14v10H1z', 'M1 11h14v2H1zM7 3h2v8H7Z', 'M3 5h3v4H3zM11 5h1v4h-1z'],
  cup: [
    '#ffca54',
    'M1 3h3V2h8v1h3v5h-2v1h-2v1H9v3h3v2H4v-2h3v-3H5V9H3V8H1Z',
    'M2 4h2v3H2zm10 0h2v3h-2zM5 8h6v1H5zm-1 6h8v1H4z',
    'M5 3h2v4H5zm3 0h2v1H8Z',
  ],
  map: [
    '#9edf72',
    'M1 4h2V3h2V2h1v1h2v1h2V3h2V2h3v10h-2v1h-2v1H9v-1H7v-1H5v1H3v1H1Z',
    'M6 3h2v9H6zm2 1h2v9H8z',
    'M2 8h2V7h3v1h3V7h2V5h2v3h-3v1H6V8H4v1H2Z',
  ],
  wallet: [
    '#ff925d',
    'M1 4h2V3h3V2h6v2h2v2h1v5h-1v2H1Z',
    'M2 4h10v1H2zm7 3h6v4H9zm-7 5h12v1H2z',
    'M10 8h2v2h-2zM3 6h4v1H3z',
  ],
  dice: [
    '#d3a6ff',
    'M2 1h12v1h1v12h-1v1H2v-1H1V2h1Z',
    'M3 3h2v2H3zm8 0h2v2h-2zM7 7h2v2H7zm-4 4h2v2H3zm8 0h2v2h-2z',
    'M2 1h12v1H2Z',
  ],
  bag: [
    '#f5a45c',
    'M5 1h6v2h2v3h1v8H2V6h1V3h2Z',
    'M6 2h4v1H6zM3 7h10v2H3zm1 4h8v2H4Z',
    'M7 7h2v3H7zm-3-3h7v1H4Z',
  ],
  gem: [
    '#8deeff',
    'M3 2h10v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3V8H1V4h2Z',
    'M2 7h12v1H2zm7 1h3v2H9zm0-5h3v3H9Z',
    'M4 3h4v1H5v2H3V4h1zM6 8h2v3H7V9H6Z',
  ],
  potion: [
    '#ff88b9',
    'M5 1h6v2h-1v3h2v1h2v6h-2v2H4v-2H2V7h2V6h2V3H5Z',
    'M5 3h6v1H5zm-2 8h10v2H3zm2 2h6v1H5Z',
    'M7 4h2v3H7zM4 8h7v1H5v2H4Z',
  ],
  book: [
    '#caa5ff',
    'M3 1h11v14H3v-1H2V2h1Z',
    'M4 1h1v11H4zm2 4h6v2H6zM3 11h11v1H3Z',
    'M4 12h9v2H4zm3-9h4v1H7Z',
  ],
  bolt: [
    '#ffcf5e',
    'M8 1h5v2h-2v3H9v1h5v1h-2v2h-2v2H8v2H6v1H4v-2h1v-3h1V9H2V7h2V5h2V3h2Z',
    'M5 8h5v1H5zm1 3h2v2H6Z',
    'M8 2h2v2H8v2H6V4h2Z',
  ],
  leaf: [
    '#a9ed72',
    'M13 1h2v8h-1v2h-2v1h-2v1H4v2H1v-2h2V6h2V4h3V3h4V2h1Z',
    'M4 11h2V9h2V7h2V5h2v3h-2v2H8v2H4Z',
    'M4 6h2V5h2v1H6v2H4Z',
  ],
  coffee: [
    '#ffb25e',
    'M1 6h14v5h-3v2h-2v1H4v-1H2v-2H1Z',
    'M12 7h2v3h-2zM2 7h9v1H2zm1 5h8v1H3Z',
    'M4 1h1v2h1v2H4V4H3V2h1zm4 1h1v1h1v2H8zM3 9h2v2H3Z',
  ],
}
const tile = computed(() => tiles[props.name] ?? tiles.gem!)
</script>
<template>
  <svg class="glyph" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <path :fill="color || tile[0]" :d="tile[1]" />
    <path fill="#261738" fill-opacity=".68" :d="tile[2]" />
    <path fill="#fff5d7" :d="tile[3]" />
  </svg>
</template>
<style scoped>
.glyph {
  width: var(--size, 36px);
  height: var(--size, 36px);
  flex: none;
  filter: drop-shadow(0 3px #100d22);
}
</style>
