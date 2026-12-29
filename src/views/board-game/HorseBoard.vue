<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { colors, track, gate, goal, legalMoves, player, type Match, type Move } from './engine'
import type { Motion } from './club'
const props = defineProps<{ m: Match; motion?: Motion; available: boolean }>()
const emit = defineEmits<{ move: [id: number] }>()
const hover = ref<number>()
watch(
  () => props.m,
  () => {
    hover.value = undefined
  },
)
const moves = computed(() => (props.available ? legalMoves(props.m) : []))
const preview = computed(() => moves.value.find((move) => move.id === hover.value))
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
const centers = colors.map((_, i) => rotate(180, 180, i))
function stall(color: number, id: number) {
  const { x, y } = centers[color]!
  return { x: x + (id % 2 ? 67 : -67), y: y + (props.m.quick ? 20 : id < 2 ? -36 : 84) }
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
function style(pt: Point) {
  return { left: pt.x / 9 + '%', top: pt.y / 9 + '%' }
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
        spot,
        step,
        moving,
        reverse: spot.y > 450 || (spot.y === 450 && spot.x > 450),
        home: props.m.quick && step === goal,
        active: seat === props.m.turn && moves.value.some((m) => m.id === id),
      }
    }),
  ),
)
const targets = computed(() =>
  moves.value.flatMap((move, i, all) => {
    if (all.findIndex((other) => move.dest === other.dest) !== i) return []
    const spot =
      move.dest === goal && props.m.quick
        ? rotate(390, 450, team.value)
        : point(team.value, move.id, move.dest)
    const label = move.knock
      ? 'Đá ngựa'
      : move.from < 0
        ? 'Xuất phát'
        : move.dest > gate
          ? 'Bậc ' + (move.dest - gate)
          : 'Tiến ' + (move.dest - move.from) + ' ô'
    return [{ ...move, spot, label }]
  }),
)
function select(id: number) {
  emit('move', id)
}
</script>
<template>
  <div class="paddock" :style="{ '--team': colors[team]!.main, '--ink': colors[team]!.dark }">
    <svg class="racetrack" viewBox="0 0 900 900" aria-hidden="true">
      <defs>
        <linearGradient id="tile" x2=".15" y2="1">
          <stop stop-color="#fffdf6" />
          <stop offset="1" stop-color="#f9f1dc" />
        </linearGradient>
        <linearGradient id="well" x2="0" y2="1">
          <stop stop-color="#d3b98f" />
          <stop offset=".18" stop-color="#f1e3c5" />
          <stop offset="1" stop-color="#fff9e8" />
        </linearGradient>
        <linearGradient id="brass" x2=".65" y2="1">
          <stop stop-color="#ffffc9" />
          <stop offset=".53" stop-color="#e8b565" />
          <stop offset="1" stop-color="#c68836" />
        </linearGradient>
        <path id="ticket-star" d="M0-20 6-6 21-5 10 5 13 20 0 12-13 20-10 5-21-5-6-6Z" />
        <path
          id="race-arrow"
          d="M-8-13 6 0-8 13"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="6"
          fill="none"
        />
        <path
          id="horse-sigil"
          d="M-65 76Q-26 48-18 5Q-36 8-46 21Q-70 26-78 8L-56-43-56-72-37-60-30-80-14-62Q42-64 70 1L45-9Q72 15 70 50L55 39Q63 72 69 76Z"
        />
        <linearGradient v-for="(c, i) of colors" :id="'lacquer' + i" :key="i" x2=".25" y2="1">
          <stop :stop-color="c.light" />
          <stop offset=".7" :stop-color="c.main" />
          <stop offset="1" :stop-color="c.main" />
        </linearGradient>
      </defs>
      <g v-for="(c, i) of colors" :key="i">
        <g :transform="'translate(' + centers[i]!.x + ' ' + centers[i]!.y + ')'">
          <rect x="-173" y="-170" width="346" height="346" rx="50" fill="#fff7df" />
          <rect
            x="-172"
            y="-173"
            width="344"
            height="345"
            rx="50"
            :fill="seats[i] ? 'url(#lacquer' + i + ')' : c.tint"
          />
          <rect
            x="-160"
            y="-161"
            width="320"
            height="320"
            rx="40"
            fill="none"
            :stroke="seats[i] ? '#fffbdf' : c.main"
            stroke-width="2.5"
            opacity=".64"
          />
          <g v-if="seats[i]" fill="#fffcea" text-anchor="middle" font-size="30" font-weight="700">
            <text y="-98" :font-size="seats[i]!.name.length > 9 ? 23 : 30">
              {{ seats[i]!.name }}
            </text>
            <g v-if="m.quick" transform="translate(0 121)" fill="#fffbe3" opacity=".77">
              <path d="M-45 0H-15 M15 0H45" stroke="currentColor" stroke-width="2" />
              <path d="M0-7 7 0 0 7-7 0Z" />
            </g>
          </g>
          <g v-else :fill="c.main" opacity=".68">
            <circle
              r="107"
              fill="none"
              :stroke="c.main"
              stroke-width="2.5"
              stroke-dasharray="1 9"
              stroke-linecap="round"
            />
            <circle r="93" fill="none" :stroke="c.main" stroke-width="3" />
            <g :transform="'scale(' + (i === 1 ? -0.81 : 0.81) + ' .81)'">
              <use href="#horse-sigil" />
              <circle cx="-37" cy="-31" r="6" :fill="c.tint" />
              <path
                d="M-61 31Q-47 34-33 20L-24 12M-23-55Q25-45 39 35M-47 60Q0 26-6-20"
                stroke-width="6"
                stroke-linecap="round"
                :stroke="c.tint"
                fill="none"
              />
            </g>
          </g>
        </g>
        <g
          v-for="(step, id) in seats[i]?.horses"
          :key="id"
          :transform="'translate(' + stall(i, id).x + ' ' + stall(i, id).y + ')'"
        >
          <circle cy="3" r="55" fill="#fffae4" opacity=".48" />
          <circle cy="-1" r="55" :fill="c.dark" opacity=".55" />
          <circle r="49" fill="url(#well)" />
          <text
            v-if="step >= 0 && (!m.quick || step !== goal)"
            text-anchor="middle"
            y="11"
            font-weight="600"
            font-size="31"
            fill="#ae956d"
            opacity=".62"
          >
            {{ id + 1 }}
          </text>
        </g>
        <g :transform="'rotate(' + 90 * i + ' 450 450)'">
          <g v-for="n of 6" :key="n" :transform="'translate(' + (n * 60 + 30) + ' 450)'">
            <rect x="-28" y="-25" width="56" height="54" rx="11" :fill="c.dark" />
            <rect x="-28" y="-28" width="56" height="54" rx="11" :fill="c.main" />
            <text
              :transform="'rotate(' + -90 * i + ')'"
              text-anchor="middle"
              font-size="26"
              font-weight="700"
              y="8"
              fill="#fffdf0"
            >
              {{ n }}
            </text>
          </g>
        </g>
      </g>
      <g
        v-for="(cell, k) of circuit"
        :key="k"
        :transform="'translate(' + cell.x + ' ' + cell.y + ')'"
      >
        <rect x="-28" y="-25" width="56" height="54" rx="11" fill="#ae8f68" />
        <rect
          x="-28"
          y="-28"
          width="56"
          height="54"
          rx="11"
          :fill="k % 13 === 0 ? colors[k / 13]!.main : 'url(#tile)'"
        />
        <use
          v-if="k % 13 === 0"
          href="#ticket-star"
          transform="translate(0 -2) scale(.83)"
          fill="#fffbec"
        />
        <use
          v-else-if="k % 13 === 12"
          href="#race-arrow"
          :transform="'rotate(' + 90 * (Math.floor(k / 13) + 1) + ')'"
          :stroke="colors[(Math.floor(k / 13) + 1) % 4]!.main"
        />
        <use
          v-else-if="k % 13 === 3 || k % 13 === 8"
          href="#race-arrow"
          :transform="
            'rotate(' + (90 * Math.floor(k / 13) - (k % 13 === 8 ? 90 : 0)) + ') scale(.67)'
          "
          stroke="#c8b99d"
        />
      </g>
      <g transform="translate(450 450)">
        <circle r="28" fill="#895638" />
        <circle cy="-2" r="27" fill="url(#brass)" />
        <path d="M0-23 5-7 21-2 5 3 0 19-5 3-21-2-5-7Z" fill="#fff8cd" />
      </g>
      <polyline
        v-if="preview"
        :points="path(preview)"
        :stroke="colors[team]!.dark"
        stroke-dasharray="2 13"
        stroke-width="7"
        stroke-linecap="round"
        fill="none"
      />
    </svg>
    <button
      v-for="t of tokens"
      :key="t.seat + '-' + t.id"
      class="steed"
      :class="{
        selectable: t.active,
        selected: t.active && preview?.id === t.id,
        hop: t.moving,
        stable: t.step < 0 || t.home,
      }"
      :style="style(t.spot)"
      :disabled="!t.active"
      :aria-label="t.name + ' · Ngựa ' + (t.id + 1)"
      @focus="hover = t.id"
      @blur="hover = undefined"
      @pointerenter="hover = t.id"
      @pointerleave="hover = undefined"
      @click="select(t.id)"
    >
      <span class="pony" :class="'pony-' + t.color" :style="{ '--dir': t.reverse ? -1 : 1 }" />
      <b v-if="t.active || t.home">{{ t.home ? '✓' : t.id + 1 }}</b>
    </button>
    <button
      v-for="t in targets"
      :key="t.id"
      class="landing"
      :class="{ take: t.knock, picked: preview?.dest === t.dest }"
      :style="style(t.spot)"
      :aria-label="'Ngựa ' + (t.id + 1) + ' · ' + t.label"
      :title="t.label"
      @pointerenter="hover = t.id"
      @pointerleave="hover = undefined"
      @focus="hover = t.id"
      @blur="hover = undefined"
      @click="select(t.id)"
    >
      <span v-if="t.knock">Đá</span>
    </button>
  </div>
</template>
<style scoped>
.paddock,
.racetrack {
  position: relative;
  width: 100%;
  height: 100%;
}
.paddock {
  container-type: inline-size;
}
.steed,
.landing {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 6.4%;
  aspect-ratio: 1;
  isolation: isolate;
  z-index: 2;
}
.steed {
  transition:
    left var(--step) linear,
    top var(--step) linear;
  cursor: default;
  border-radius: 50%;
}
.steed.stable {
  width: 11.5%;
}
.steed::before {
  content: '';
  position: absolute;
  inset: 28% 0 1%;
  border-radius: 50%;
  background: #38170052;
  transform: translate(8%, 2%);
  filter: blur(0.36cqw);
}
.steed .pony {
  position: absolute;
  inset: -50% -16% 18%;
  transform: scaleX(var(--dir));
  transition: translate 0.16s;
  filter: drop-shadow(0.18cqw 0.36cqw 0.15cqw #42240a47);
}
.steed.stable .pony {
  inset: -28% -12% 4%;
}
.steed.selectable {
  cursor: pointer;
  z-index: 5;
}
.steed.selectable:before {
  inset: -5%;
  transform: none;
  border: 0.4cqw solid var(--ink);
  background: #fff0ba;
  box-shadow: 0 0 0 0.25cqw #fff8d4;
  filter: none;
}
.steed b {
  position: absolute;
  right: -15%;
  bottom: -13%;
  width: 54%;
  aspect-ratio: 1;
  background: var(--ink);
  color: #fff;
  border: 0.28cqw solid #fffdec;
  font-size: 2.05cqw;
  display: grid;
  place-items: center;
  line-height: 1;
  border-radius: 50%;
}
.steed.stable b {
  width: 34%;
  right: 0;
  bottom: -4%;
}
.steed.selected .pony {
  translate: 0 -13%;
}
.steed.hop {
  z-index: 8;
}
.steed.hop .pony {
  animation: jump var(--step) ease-in-out infinite;
}
.landing {
  width: 6.1%;
  background: #fff6d077;
  border: 0.37cqw dashed var(--ink);
  border-radius: 50%;
  z-index: 4;
}
.landing:after {
  content: '';
  position: absolute;
  inset: 27%;
  background: var(--team);
  border-radius: 50%;
  box-shadow: 0 0 0 0.22cqw #fff;
}
.landing.picked {
  background: #ffe7a7;
  border-style: solid;
  box-shadow: 0 0 0 0.32cqw #fff;
}
.landing.take {
  background: transparent;
  border-color: #a22320;
}
.landing.take:after {
  display: none;
}
.landing.take span {
  position: absolute;
  top: -85%;
  left: 50%;
  transform: translateX(-50%);
  background: #a22320;
  color: white;
  font-size: 1.7cqw;
  border-radius: 10px;
  padding: 0.2cqw 1cqw;
}
@keyframes jump {
  50% {
    translate: 0 -20%;
  }
}
</style>
