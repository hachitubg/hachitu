<script setup lang="ts">
defineProps<{ values: number[]; count: number; rolling: boolean }>()
const pips = [[5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]]
// Opposite faces add up to seven.
const faces = [
  'rotateY(0deg)',
  'rotateY(90deg)',
  'rotateX(90deg)',
  'rotateX(-90deg)',
  'rotateY(-90deg)',
  'rotateY(180deg)',
]
const angles = [
  '',
  'rotateY(-90deg)',
  'rotateX(-90deg)',
  'rotateX(90deg)',
  'rotateY(90deg)',
  'rotateY(-180deg)',
]
</script>
<template>
  <div
    class="dice-cup"
    :class="{ rolling }"
    role="img"
    :aria-label="
      rolling ? 'Đang tung' : values.length ? 'Xúc xắc ' + values.join(' và ') : 'Chưa tung'
    "
  >
    <div v-for="i of count" :key="i" class="die">
      <div
        class="die-core"
        :style="{
          transform:
            'rotateX(-16deg) rotateY(-19deg) ' + angles[(values[i - 1] ?? (i === 2 ? 4 : 5)) - 1],
        }"
      >
        <div
          v-for="(face, f) of faces"
          :key="f"
          :style="{ transform: face + ' translateZ(calc(var(--size) * .49))' }"
        >
          <i
            v-for="pip of pips[f]"
            :key="pip"
            :style="{ gridArea: Math.floor((pip - 1) / 3) + 1 + ' / ' + (((pip - 1) % 3) + 1) }"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.dice-cup {
  --size: clamp(48px, 7.6dvh, 78px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--size) * 0.5);
  height: calc(var(--size) * 2.1);
  perspective: 700px;
  position: relative;
}
.dice-cup:before {
  content: '';
  position: absolute;
  inset: 5% 0;
  border-radius: 50%;
  background: radial-gradient(ellipse closest-side, #ffefb620, transparent);
}
.die,
.die-core,
.die-core div {
  width: var(--size);
  height: var(--size);
  transform-style: preserve-3d;
}
.die {
  position: relative;
  transform: rotateZ(-9deg);
}
.die:nth-child(2) {
  transform: rotateZ(11deg) translateY(6%);
  animation-direction: reverse;
}
.die:after {
  content: '';
  position: absolute;
  border-radius: 50%;
  width: 128%;
  height: 25%;
  top: 118%;
  left: -14%;
  filter: blur(4px);
  background: #071c1999;
  transform: translateZ(-58px);
}
.die-core div {
  position: absolute;
  display: grid;
  grid-template: repeat(3, 1fr) / repeat(3, 1fr);
  background: var(--shell, linear-gradient(130deg, #fff, #fff8df 66%, #ffe3ad));
  border: 1px solid #fff0d6;
  box-shadow:
    inset -2px -2px 4px #d69967a1,
    inset 1px 2px 2px white;
  backface-visibility: hidden;
  border-radius: 17%;
  padding: 8%;
}
.die-core div:before {
  content: '';
  position: absolute;
  inset: 1%;
  border-radius: 16%;
  background: #edcca3;
  transform: translateZ(-2px);
}
.die-core i {
  align-self: center;
  justify-self: center;
  width: 73%;
  aspect-ratio: 1;
  background: var(--pip, #233630);
  border-radius: 50%;
  box-shadow:
    inset 1px 2px 2px #0008,
    0 1px white;
}
.die-core div:first-child i {
  width: 105%;
  background: var(--pip, #d6442b);
}
.rolling .die-core {
  animation: club-toss var(--roll) cubic-bezier(0.22, 0.65, 0.26, 1);
}
.rolling .die:nth-child(2) .die-core {
  animation-direction: reverse;
  animation-timing-function: ease-in;
}
@keyframes club-toss {
  0% {
    transform: rotateX(0deg) rotateY(0deg);
  }
  45% {
    transform: translateY(-38%) rotateX(270deg) rotateY(-350deg) rotateZ(160deg);
  }
  80% {
    transform: translateY(10%) rotateX(450deg) rotateY(-670deg);
  }
}
@media (max-width: 950px) {
  .dice-cup {
    --size: 36px;
  }
}
</style>
