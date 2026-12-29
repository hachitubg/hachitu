<script setup lang="ts">
import { computed, ref } from 'vue'
import { colors, track, gate, goal, legalMoves, player, type Match, type Move } from './engine'
import type { Motion } from './club'
const props = defineProps<{ m: Match; motion?: Motion; manual: boolean; preview?: number }>()
defineEmits<{ move: [id: number] }>()
const hover = ref<number>()
const moves = computed(() => (props.manual ? legalMoves(props.m) : []))
const target = computed(
  () =>
    moves.value.find((move) => move.id === (props.preview ?? hover.value)) ??
    (moves.value.length === 1 ? moves.value[0] : undefined),
)
const team = computed(() => player(props.m).color)
const seats = computed(() => colors.map((_, i) => props.m.players.find((p) => p.color === i)))
type Point = { x: number; y: number }
function rotate(x: number, y: number, color: number): Point {
  for (let i = 0; i < color; i++) [x, y] = [900 - y, x]
  return { x, y }
}
const circuit = Array.from({ length: 52 }, (_, i) => {
  const t = i % 13
  return rotate(
    t < 6 ? t * 60 + 30 : t === 12 ? 450 : 390,
    t < 6 ? 390 : t === 12 ? 30 : (11 - t) * 60 + 30,
    Math.floor(i / 13),
  )
})
function stall(color: number, id: number) {
  const x = color === 0 || color === 3 ? 180 : 720,
    y = color < 2 ? 180 : 720
  return { x: x + (id % 2 ? 65 : -65), y: y + (props.m.quick ? 12 : id < 2 ? -48 : 78) }
}
function point(color: number, id: number, n: number): Point {
  if (n < 0 || (props.m.quick && n === goal)) return stall(color, id)
  if (n > gate) return rotate(30 + (n - gate) * 60, 450, color)
  return circuit[track(color, n)]!
}
function path(move: Move) {
  return Array.from({ length: move.dest - move.from + 1 }, (_, i) => {
    const { x, y } = point(team.value, move.id, move.from + i)
    return x + ',' + y
  }).join(' ')
}
const tokens = computed(() =>
  props.m.players.flatMap((p, seat) =>
    p.horses.map((v, id) => {
      const moving = props.motion?.seat === seat && props.motion.id === id
      const step = moving ? props.motion!.step : v
      const spot = point(p.color, id, step)
      return {
        id,
        seat,
        color: p.color,
        name: p.name,
        x: spot.x,
        y: spot.y,
        step,
        moving,
        placed: props.m.quick ? step === goal : step >= gate + 3,
        active: seat === props.m.turn && moves.value.some((m) => m.id === id),
      }
    }),
  ),
)
</script>
<template>
  <div class="track-surface">
    <svg viewBox="0 0 900 900" aria-hidden="true" class="raceway">
      <defs>
        <linearGradient id="ivory" x2="0" y2="1">
          <stop stop-color="#fff" />
          <stop offset="1" stop-color="#ffeac3" />
        </linearGradient>
        <linearGradient id="gold" x2="0" y2="1">
          <stop stop-color="#ffffb9" />
          <stop offset=".55" stop-color="#ffce49" />
          <stop offset="1" stop-color="#fc9617" />
        </linearGradient>
        <path id="race-star" d="M0-22 6-7 22-6 10 5 14 21 0 12-14 21-10 5-22-6-6-7Z" />
        <pattern id="racepattern" width="46" height="46" patternUnits="userSpaceOnUse">
          <path d="M23 0 46 23 23 46 0 23Z" fill="white" opacity=".08" />
        </pattern>
        <g v-for="(c, i) of colors" :key="i">
          <linearGradient :id="'stable' + i" x2=".25" y2="1">
            <stop :stop-color="c.light" />
            <stop offset=".37" :stop-color="c.main" />
            <stop offset="1" :stop-color="c.dark" />
          </linearGradient>
          <linearGradient :id="'pony' + i">
            <stop :stop-color="c.dark" />
            <stop offset=".23" :stop-color="c.main" />
            <stop offset=".53" :stop-color="c.light" />
            <stop offset=".87" :stop-color="c.main" />
            <stop offset="1" :stop-color="c.dark" />
          </linearGradient>
          <g :id="'knight' + i" stroke-linejoin="round">
            <ellipse cx="50" cy="94" rx="39" ry="7" fill="#4b1b30" opacity=".23" />
            <path
              d="M23 75Q29 63 24 50L7 55Q7 48 18 40L3 38Q9 25 24 22L17 16Q36 4 54 12L58 8 67 16Q46 34 43 51L51 73Z"
              :fill="'url(#stable' + i + ')'"
              :stroke="c.dark"
              stroke-width="4"
            />
            <path
              d="M29 74C41 53 21 25 54 14L55 3Q67 4 70 19L91 41Q98 51 86 58Q78 61 64 48Q57 58 73 74Z"
              :fill="'url(#pony' + i + ')'"
              :stroke="c.dark"
              stroke-width="4"
            />
            <path
              d="M36 43Q36 22 55 18M70 23 85 39M16 30 29 25"
              stroke="white"
              opacity=".7"
              fill="none"
              stroke-width="4"
              stroke-linecap="round"
            />
            <circle cx="68" cy="31" r="6" fill="#fff" />
            <circle cx="70" cy="32" r="4" fill="#291332" />
            <circle cx="86" cy="48" r="2.8" :fill="c.dark" />
            <path
              d="M24 69Q50 66 76 69L84 87Q84 96 50 96T16 87Z"
              :fill="'url(#stable' + i + ')'"
              :stroke="c.dark"
              stroke-width="4"
            />
            <path
              d="M23 71Q51 68 77 71"
              stroke="url(#gold)"
              stroke-width="6"
              stroke-linecap="round"
            />
          </g>
        </g>
      </defs>
      <g v-for="(c, i) of colors" :key="i">
        <g
          :transform="
            'translate(' + (i === 0 || i === 3 ? 180 : 720) + ' ' + (i < 2 ? 180 : 720) + ')'
          "
        >
          <rect x="-165" y="-160" width="330" height="328" rx="54" :fill="c.dark" />
          <rect
            x="-165"
            y="-165"
            width="330"
            height="322"
            rx="54"
            :fill="'url(#stable' + i + ')'"
            :stroke="team === i ? '#fff9ad' : c.light"
            :stroke-width="team === i ? 8 : 3"
          />
          <rect x="-158" y="-160" width="316" height="317" rx="49" fill="url(#racepattern)" />
          <rect
            x="-150"
            y="-150"
            width="300"
            height="292"
            rx="44"
            stroke="white"
            stroke-opacity=".48"
            fill="none"
            stroke-width="3"
          />
          <template v-if="seats[i]">
            <rect x="-108" y="-145" width="216" height="39" rx="19" :fill="c.dark" opacity=".75" />
            <text y="-117" text-anchor="middle" fill="#fff" font-size="23" font-weight="800">
              {{ seats[i]!.name.slice(0, 12) }}
            </text>
            <use
              v-if="m.quick"
              href="#race-star"
              transform="translate(0 110) scale(.76)"
              fill="url(#gold)"
            />
          </template>
          <g v-else opacity=".32" fill="#fff">
            <path
              d="M0-112 92-83V5Q92 66 0 112-92 66-92 5V-83Z"
              stroke="white"
              stroke-width="9"
              fill="none"
            />
            <use href="#race-star" transform="translate(0 -10) scale(2.4)" />
          </g>
        </g>
        <g
          v-for="(_, id) of seats[i]?.horses"
          :key="id"
          :transform="'translate(' + stall(i, id).x + ' ' + stall(i, id).y + ')'"
        >
          <circle cy="3" r="53" :fill="c.light" opacity=".9" />
          <circle cy="-1" r="53" :fill="c.dark" />
          <circle cy="4" r="46" :fill="c.tint" />
          <circle cy="4" r="38" :fill="c.main" opacity=".14" />
        </g>
        <g :transform="'rotate(' + 90 * i + ' 450 450)'">
          <rect x="59" y="419" width="356" height="62" rx="18" :fill="c.light" opacity=".62" />
          <g v-for="j of 6" :key="j" :transform="'translate(' + (30 + 60 * j) + ' 450)'">
            <rect x="-26" y="-23" width="52" height="51" rx="14" :fill="c.dark" />
            <rect x="-26" y="-26" width="52" height="49" rx="14" :fill="'url(#stable' + i + ')'" />
            <text
              text-anchor="middle"
              :transform="'rotate(' + -90 * i + ')'"
              y="9"
              fill="white"
              :stroke="c.dark"
              stroke-width="2"
              paint-order="stroke"
              font-size="27"
              font-weight="800"
            >
              {{ j }}
            </text>
          </g>
        </g>
      </g>
      <g
        v-for="(cell, k) of circuit"
        :key="k"
        :transform="'translate(' + cell.x + ' ' + cell.y + ')'"
      >
        <circle r="26" cy="2" fill="#c38446" />
        <circle
          r="26"
          cy="-1"
          :fill="k % 13 === 0 ? 'url(#stable' + k / 13 + ')' : 'url(#ivory)'"
          stroke="#e6b675"
          stroke-width="2.5"
        />
        <circle
          v-if="k % 13 !== 0 && k % 13 !== 12"
          cy="-1"
          r="19"
          fill="none"
          stroke="#d6a46c"
          opacity=".45"
          stroke-width="2.5"
        />
        <use
          v-else-if="k % 13 === 0"
          href="#race-star"
          transform="translate(0 -3) scale(.78)"
          fill="white"
        />
        <path
          v-else
          :transform="'rotate(' + 90 * (Math.floor(k / 13) + 1) + ')'"
          d="M-10-15 9-1-10 13"
          stroke-width="8"
          fill="none"
          :stroke="colors[(Math.floor(k / 13) + 1) % 4]!.main"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </g>
      <circle cx="450" cy="450" r="31" fill="#b0641a" />
      <circle cx="450" cy="447" r="30" fill="url(#gold)" />
      <use href="#race-star" fill="white" transform="translate(450 444) scale(.94)" />
      <g v-if="target" pointer-events="none">
        <polyline
          :points="path(target)"
          fill="none"
          stroke="#302467"
          stroke-linecap="round"
          stroke-dasharray="3 14"
          stroke-width="8"
        />
        <circle
          :cx="point(team, target.id, target.dest).x"
          :cy="point(team, target.id, target.dest).y"
          r="28"
          fill="none"
          stroke-width="7"
          :stroke="target.knock ? '#f32052' : '#31296c'"
          class="target-marker"
        />
      </g>
    </svg>
    <button
      v-for="t in tokens"
      :key="t.seat + '-' + t.id"
      class="knight-token"
      :class="{
        home: t.step < 0 || (m.quick && t.placed),
        active: t.active,
        leaping: t.moving,
        focused: t.active && target?.id === t.id,
      }"
      :disabled="!t.active"
      :style="{ left: t.x / 9 + '%', top: t.y / 9 + '%', '--team': colors[t.color]!.dark }"
      :aria-label="t.name + ' · Ngựa ' + (t.id + 1)"
      @pointerenter="hover = t.id"
      @pointerleave="hover = undefined"
      @focus="hover = t.id"
      @blur="hover = undefined"
      @click="$emit('move', t.id)"
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <use :href="'#knight' + t.color" />
        <circle
          cx="50"
          cy="82"
          r="19"
          :fill="t.placed ? '#ffdf64' : '#fffded'"
          stroke="var(--team)"
          stroke-width="3"
        />
        <text
          x="50"
          y="94"
          text-anchor="middle"
          font-weight="900"
          font-size="33"
          fill="var(--team)"
        >
          {{ t.placed && m.quick ? '✓' : t.id + 1 }}
        </text>
      </svg>
    </button>
  </div>
</template>
<style scoped>
.track-surface,
.raceway {
  width: 100%;
  height: 100%;
  position: relative;
}
.knight-token {
  position: absolute;
  width: 7.6%;
  aspect-ratio: 1;
  transform: translate(-50%, -71%);
  transition:
    left var(--step) linear,
    top var(--step) linear,
    width 0.16s;
  z-index: 2;
  overflow: visible;
}
.knight-token.home {
  width: 10.4%;
  transform: translate(-50%, -56%);
}
.knight-token svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 3px 2px #3a153548);
  transition: transform 0.16s;
}
.knight-token.active,
.knight-token.leaping {
  z-index: 4;
}
.knight-token.active:before {
  content: '';
  position: absolute;
  bottom: -6%;
  left: 1%;
  width: 98%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #fff590;
  box-shadow:
    0 0 0 3px #fff,
    0 0 0 6px #fcb424,
    0 0 26px 10px #ffe34a;
  animation: horse-pulse 1.2s ease-in-out infinite;
}
.knight-token.focused svg,
.knight-token.active:hover svg {
  transform: translateY(-9%) scale(1.1);
}
.knight-token.leaping svg {
  animation: horse-hop var(--step) ease-in-out infinite;
}
.target-marker {
  animation: horse-pulse 0.7s ease infinite;
}
@keyframes horse-hop {
  50% {
    transform: translateY(-16%) rotate(-5deg);
  }
}
@keyframes horse-pulse {
  50% {
    opacity: 0.54;
  }
}
</style>
