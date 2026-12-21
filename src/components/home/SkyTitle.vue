<script setup lang="ts">
import { useMotion } from '@/composables/useMotion'
const { reduced } = useMotion()
defineEmits<{ guide: [] }>()
</script>
<template>
  <header class="sky-title" :class="{ animated: !reduced }">
    <h1 aria-label="HACHITU">
      <svg viewBox="-3 -3 47 14" aria-hidden="true" shape-rendering="crispEdges">
        <defs>
          <path
            id="wordmark"
            fill-rule="evenodd"
            d="M0 0h1.5v3h2V0H5v7H3.5V4.5h-2V7H0z M6 7V1h1V0h3v1h1v6H9.5V4.5h-2V7z M7.5 1.5V3h2V1.5z M13 0h4v1.5h-3.5v4H17V7h-4V6h-1V1h1z M18 0h1.5v3h2V0H23v7h-1.5V4.5h-2V7H18z M24 0h5v1.5h-1.75v4H29V7h-5V5.5h1.75v-4H24Z M30 0h5v1.5h-1.75V7h-1.5V1.5H30Z M36 0h1.5v5.5h2V0H41v6h-1v1h-3V6h-1Z"
          />
        </defs>
        <use href="#wordmark" transform="translate(0 1)" stroke="#241837" stroke-width="1.5" />
        <use href="#wordmark" stroke="#241837" stroke-width="1.4" />
        <use href="#wordmark" transform="translate(0 .6)" fill="#ffa947" />
        <use href="#wordmark" fill="#fff6cf" />
      </svg>
    </h1>
    <button
      aria-label="Hướng dẫn khám phá"
      title="Hướng dẫn khám phá"
      aria-haspopup="dialog"
      @click="$emit('guide')"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 16 16"
        shape-rendering="crispEdges"
        aria-hidden="true"
      >
        <path
          fill="#37234c"
          d="M4 1h6v1h2v2h1v6h-1v1h1v1h1v1h1v2h-3v-1h-1v-1h-1v-1H4v-1H2V9H1V4h1V2h2Z"
        />
        <path fill="#82dedf" d="M4 3h6v1h1v5h-1v1H4V9H3V4h1Z" />
        <path fill="white" d="M5 4h3v1H6v2H4V5h1Z" />
      </svg>
    </button>
    <p>Chào mừng tới thế giới nhỏ của HachiTu, <br />cùng khám phá các ứng dụng của mình nhé.</p>
  </header>
</template>
<style scoped>
.sky-title {
  pointer-events: none;
  position: absolute;
  top: calc(env(safe-area-inset-top) + clamp(8px, 3.4vh, 48px));
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  text-align: center;
  color: white;
}
h1 {
  width: clamp(178px, min(56vw, 37vh), 360px);
  margin: auto;
  filter: drop-shadow(0 4px 6px #33194536);
}
button {
  position: absolute;
  left: calc(50% + clamp(89px, min(28vw, 18.5vh), 180px));
  top: clamp(0px, 1.4vh, 18px);
  pointer-events: auto;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle, #fff6d9 49%, #392649 51% 56%, transparent 58%);
  filter: drop-shadow(0 2px #392649);
}
button:hover {
  transform: translateY(-2px);
}
p {
  margin: -0.35em auto 0;
  max-width: min(89vw, 44ch);
  text-wrap: balance;
  font-size: clamp(min(13px, 3.75vw), 1.25vw, 17px);
  font-weight: 600;
  line-height: 1.45;
  text-shadow:
    0 2px 2px #281633,
    0 0 4px #281633,
    0 0 10px #281633;
}
@media (max-height: 560px) {
  .sky-title {
    top: env(safe-area-inset-top);
  }
  h1 {
    width: 146px;
  }
  button {
    top: 0;
    left: calc(50% + 74px);
  }
  p {
    font-size: 12px;
    max-width: 89vw;
  }
}

p {
  position: relative;
}
p::before,
p::after {
  content: '';
  position: absolute;
  top: 40%;
  height: 10px;
  width: 10px;
  background: #ffe395;
  clip-path: polygon(
    40% 0,
    60% 0,
    60% 30%,
    70% 30%,
    70% 40%,
    100% 40%,
    100% 60%,
    70% 60%,
    70% 70%,
    60% 70%,
    60% 100%,
    40% 100%,
    40% 70%,
    30% 70%,
    30% 60%,
    0 60%,
    0 40%,
    30% 40%,
    30% 30%,
    40% 30%
  );
  filter: drop-shadow(0 1px #3d234e);
}
p::before {
  left: -12px;
}
p::after {
  right: -12px;
}
.sky-title.animated {
  p {
    animation: greeting 0.65s ease-out both;
  }
  p::before,
  p::after {
    animation: twinkle 3.2s ease-in-out infinite;
  }
  p::after {
    animation-delay: -1.6s;
  }
}
@keyframes greeting {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0.45;
    transform: scale(0.7);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}
</style>
