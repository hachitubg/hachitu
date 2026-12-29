<script setup lang="ts">
import type { HomepageProjectLink } from '@/data/homepage'

defineProps<{ icon: HomepageProjectLink['icon'] }>()
</script>
<template>
  <svg
    class="illustration"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="#372445"
    shape-rendering="crispEdges"
  >
    <g v-if="icon === 'sprout'">
      <path
        d="M3 4h6v1h2v2h1V5h1V3h2V2h7v5h-1v2h-2v1h-5v3h6v4h-1v3h-1v2H6v-2H5v-3H4v-4h7v-2H6v-1H4V8H3Z"
      />
      <path
        fill="#42a662"
        d="M4 5h5v1h1v1h1v2h2V5h1V4h1V3h6v4h-1v1h-2v1h-4v1h-1v3h-1v-3H6V9H5V8H4Z"
      />
      <path fill="#9ce64b" d="M4 5h5v1h1v2H7V7H5V6H4zm9 2V5h2V4h1V3h5v2h-4v1h-2v1Z" />
      <path fill="#f0ff9e" d="M5 5h3v1H5zm12-2h3v1h-3z" />
      <path fill="#b65045" d="M5 14h14v2h-1v3h-1v2H7v-2H6v-3H5Z" />
      <path fill="#f38a54" d="M5 14h12v2H5zm2 3h9v2h-1v2H8v-2H7z" />
      <path fill="#ffcf89" d="M6 14h5v1H6zm2 3h2v2H8z" />
    </g>
    <g v-else-if="icon === 'notebook'">
      <path d="M5 2h14v1h1v15h1v3h-3v2l-2-1-2 1v-2H5v-1H3V4h1V3h1Z" />
      <path fill="#8a58cf" d="M5 4h1V3h13v13H6v1H4V5h1Z" />
      <path fill="#c19aff" d="M8 3h10v12H8zM5 4h1v12H5Z" />
      <path fill="#f0d6ff" d="M8 3h10v1H8zm0 1h1v10H8Z" />
      <path fill="#563386" d="M10 6h7v5h-7Z" />
      <path fill="#fff6e1" d="M10 6h7v4h-7zM5 18h1v-1h12v3H5Z" />
      <path fill="#a997ce" d="M11 8h5v1h-5zM6 19h12v1H6z" />
      <path fill="#ff7297" d="M14 17h3v5h-1v-1h-1v1h-1Z" />
    </g>
    <g v-else-if="icon === 'scroll'">
      <path d="M4 2h15v1h2v2h1v3h-6v8h2v1h1v3h-1v1h-2v1H4v-1H2v-2H1v-3h2V4h1Z" />
      <path fill="#f7b861" d="M5 3h12v2h-2v11H4V5h1zM18 4h2v1h1v2h-4V5h1Z" />
      <path fill="#ffedb0" d="M5 4h10v1h-1v11H5z" />
      <path fill="#b16350" d="M6 6h5v1H6zm0 3h7v1H6zm0 3h4v1H6Z" />
      <path fill="#eb584e" d="M2 17h14v1h1v2h-1v1H4v-1H3v-1H2Z" />
      <path fill="#ff9c64" d="M3 17h12v1H3z" />
      <path d="M12 14h3v-3h2V9h1v2h2v2h3v2h-2v2h-2v3h-2v-2h-2v-2h-3Z" />
      <path fill="#978ca9" d="M13 14h3v-2h1v-1h1v2h2v1h2v1h-2v1h-2v2h-1v-2h-2v-1h-2Z" />
      <path fill="#ffecb0" d="M17 13h2v2h-2Z" />
    </g>
    <g v-else-if="icon === 'rice'">
      <path d="M14 11V9h1V7h1V5h1V3h1V1h2v3h-1v2h-1v2h1V7h1V6h1V5h2v2h-1v1h-1v1h-1v1h-1v3Z" />
      <path fill="#ec9652" d="M17 7V5h1V3h1v2h-1v2Zm2 2V8h1V7h1v1h-1v1Z" />
      <path d="M1 11h1V9h2V7h2V6h3V5h4v1h3v1h2v2h2v2h2v4h-1v2h-2v2h-3v3H7v-3H4v-2H2v-2H1Z" />
      <path fill="#fffae4" d="M3 11v-1h2V8h2V7h3V6h3v1h2v1h2v2h2v1Z" />
      <path fill="#c2bbd8" d="M5 10h2v1H5zM9 8h1v1H9zm5 1h2v2h-2zM8 20h7v1H8Z" />
      <path fill="#b43749" d="M2 12h19v3h-1v1h-2v2h-2v1H7v-1H5v-2H3v-1H2Z" />
      <path fill="#ff7056" d="M2 12h18v2h-2v1h-2v2h-3v1H8v-1H6v-1H4v-2H2Z" />
      <path fill="#ffd078" d="M2 12h19v1H2zm3 3h2v1H5Z" />
    </g>
    <g v-else-if="icon === 'paw'">
      <path
        d="M7 2h3v1h1v5h-1v1H7V8H6V3h1zm7 0h3v1h1v5h-1v1h-3V8h-1V3h1ZM2 7h3v2h1v4H5v1H2v-1H1V8h1zm17 0h3v1h1v5h-1v1h-3v-1h-1V9h1ZM9 10h6v1h1v1h1v2h2v1h1v5h-1v1h-2v1h-4v-1h-2v1H7v-1H5v-1H4v-5h1v-1h2v-2h1v-1h1Z"
      />
      <path
        fill="#df597b"
        d="M7 3h3v5H7zm7 0h3v5h-3zM2 8h2v1h1v4H2Zm18 0h2v5h-3V9h1ZM9 11h6v2h1v2h2v1h1v3h-1v1h-2v1h-3v-1h-2v1H8v-1H6v-1H5v-3h1v-1h2v-2h1Z"
      />
      <path
        fill="#ff9ea1"
        d="M7 3h3v3H7zm7 0h3v3h-3zM2 8h2v3H2zm18 0h2v3h-2zm-10 3h4v1h1v2h1v2h1v2h-3v1h-4v1H7v-1H6v-3h2v-2h1v-2h1Z"
      />
      <path fill="#fff0cf" d="M8 3h1v2H8zm7 0h1v2h-1zm-5 10h2v1h-2zm-2 2h2v2H8Z" />
    </g>
    <g v-else-if="icon === 'resume'">
      <path d="M4 2h5V1h6v1h5v1h1v18h-1v1H4v-1H3V3h1Z" />
      <path fill="#5087bb" d="M4 3h16v18H4z" />
      <path fill="#9ddaf6" d="M4 3h15v17H4z" />
      <path fill="#fffdfa" d="M6 5h12v14H6Z" />
      <path d="M8 3h8v3H8Z" />
      <path fill="#ffd16a" d="M9 3h2V2h2v1h2v2H9Z" />
      <path fill="#597bcc" d="M10 8h4v3h-1v1h-2v-1h-1zm-1 5h1v-1h4v1h1v2H9Z" />
      <path fill="#98b3ce" d="M8 16h8v1H8z" />
      <path d="M17 13h2v2h2v2h2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h2v-2h2Z" />
      <path fill="#ffca53" d="M17 15h2v1h1v1h1v2h-2v2h-2v-2h-2v-2h2Z" />
    </g>
    <g v-else-if="icon === 'feed'">
      <path
        d="M6 3h2V2h8v1h2v2h-1v2h-1v1h2v2h2v3h1v6h-1v2h-2v1H6v-1H4v-2H3v-6h1v-3h2V8h2V7H7V5H6Z"
      />
      <path
        fill="#d58748"
        d="M7 4h2V3h6v1h2v1h-2v1H9V5H7Zm1 4h8v1h1v2h2v2h1v6h-2v2H6v-1H5v-2H4v-5h1v-2h2V9h1Z"
      />
      <path fill="#ffd682" d="M9 3h4v2H9zM8 9h7v1h2v3h1v5h-2v1H6v-1H5v-5h1v-2h2Z" />
      <path fill="#fff3c0" d="M8 10h2v1H8zm-2 2h2v2H6z" />
      <path fill="#be5434" d="M8 7h8v1H8Z" />
      <path fill="#925336" d="M11 10h2v3h-2Zm-3 3h2v1h1v1h2v-1h1v-1h2v2h-2v1h-1v2h-2v-2h-1v-1H8z" />
    </g>
    <g v-else-if="icon === 'flask'">
      <path
        d="M8 2h8v4h-1v4h1v2h2v2h2v2h1v2h1v2h-1v1h-1v1H4v-1H3v-1H2v-2h1v-2h1v-2h2v-2h2v-2h1V6H8Z"
      />
      <path fill="#b8e9ef" d="M9 3h6v2H9zm1 3h4v5h1v2h2v2h2v2h1v3H4v-3h1v-2h2v-2h2v-2h1Z" />
      <path fill="#46baac" d="M8 13h8v1h1v1h2v2h1v1h1v2h-1v1H4v-1H3v-2h1v-1h1v-2h2v-1h1Z" />
      <path fill="#82ecb2" d="M7 14h9v2h1v2h1v1H5v-3h2Z" />
      <path fill="#fff" d="M10 6h1v5h-1zM8 14h2v2H8zm-2 2h2v2H6zm7 1h1v1h-1Z" />
      <path fill="#39b390" d="M18 4h3v3h-3zm-1 5h2v2h-2zM4 6h2v2H4Z" />
    </g>
    <g v-else-if="icon === 'sushi'">
      <path d="M7 5h12v1h2v2h1v1h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H2v-2H1v-5h1V9h1V8h1V7h2V6h1Z" />
      <path fill="#ccc1df" d="M3 12h18v5h-2v1h-2v1H5v-1H4v-2H3Z" />
      <path fill="#fff7de" d="M3 14h14v2h-2v1H5v-1H3z" />
      <path fill="#c73e45" d="M2 11h1V9h2V8h2V7h2V6h10v1h1v1h1v2h1v3h-2v1h-2v1H2Z" />
      <path fill="#ff765d" d="M2 11h1V9h2V8h2V7h2V6h10v1h1v1h1v2h-2v1h-2v2H2Z" />
      <path fill="#ffcf99" d="M4 10h2v1h1v2H5v-2H4zm3-2h2v1h1v2H8v-1H7zm9-2h2v1h1v2h-2V8h-1Z" />
      <path d="M13 5h4v2h-1v1h-2v2h-1v9H9v-9h1V8h1V7h2Z" />
      <path fill="#486465" d="M14 6h2v1h-2v2h-2v2h-2V9h1V8h2V7h1Z" />
    </g>
    <g v-else>
      <path
        d="M2 7h2V6h2V4h3v1h1v2h1V4h2V2h4v3h2V4h3v4h-1v2h-1v1h3v4h-2v3h-1v3h-2v1H6v-1H4v-3H3v-3H1v-4h2V9H2Z"
      />
      <path
        fill="#50aa56"
        d="M3 7h3v1h2V6h1v2h2v3H4V9H3zm9-2h2V3h2v3h-1v2h-1v2h-2zm4 3h2V6h2V5h1v3h-1v1h-2v2h-2Z"
      />
      <path fill="#b3e754" d="M4 7h2v1h1v1H4zm10-4h1v2h-1zm4 3h2v2h-2Z" />
      <path fill="#ff7745" d="M9 8h3V7h2v2h1v2H9Z" />
      <path fill="#f9b34c" d="M2 12h20v2H2zm2 3h16v2h-1v3h-1v1H6v-1H5v-3H4Z" />
      <path fill="#bc633c" d="M2 13h20v1H2zm5 2h2v4H7zm4 0h2v4h-2zm4 0h2v4h-2zm-9 5h12v1H6Z" />
      <path fill="#ffe99b" d="M3 12h8v1H3zm2 3h1v2H5z" />
    </g>
  </svg>
</template>
<style scoped>
.illustration {
  width: var(--project-icon, 48px);
  height: var(--project-icon, 48px);
}
</style>
