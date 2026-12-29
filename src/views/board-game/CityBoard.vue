<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { coast, colors, districts, player, rent, type Match, type Place } from './engine'
import type { Motion } from './club'
const props = defineProps<{ m: Match; motion?: Motion }>()
defineEmits<{ inspect: [id: number] }>()
const icons: Record<Place['kind'], string> = {
  port: 'flag',
  market: 'shopping-bag',
  gift: 'gift',
  park: 'party-popper',
  tax: 'receipt',
  boat: 'ship',
  lot: 'landmark',
}
const cells = coast.map((_, i) => ({
  x: i < 7 ? 0 : i < 14 ? i - 7 : i < 21 ? 7 : 28 - i,
  y: i < 7 ? 7 - i : i < 14 ? 0 : i < 21 ? i - 14 : 7,
}))
const current = computed(() => props.motion?.step ?? player(props.m).pos)
const owner = (i: number) => props.m.players[props.m.lots[i]!.owner]
const tokens = computed(() => {
  const positions = props.m.players.map((p, id) =>
    p.out ? -1 : props.motion?.seat === id ? props.motion.step : p.pos,
  )
  return positions.flatMap((pos, id) => {
    if (pos < 0) return []
    const p = props.m.players[id]!,
      c = colors[p.color]!,
      cell = cells[pos]!
    const count = positions.filter((x) => x === pos).length
    const index = positions.slice(0, id).filter((x) => x === pos).length
    const shift = (index - (count - 1) / 2) * (count === 4 ? 2.8 : 3.3)
    return [
      {
        id,
        name: p.name,
        number: id + 1,
        x: cell.x * 12.5 + 6.25 + shift,
        y: cell.y * 12.5 + 10.8 - (index % 2) * 1.4,
        c,
      },
    ]
  })
})
</script>
<template>
  <div class="coastal">
    <div class="bay">
      <img src="/board-game/capital.webp" alt="" />
      <i
        v-for="i of 12"
        :key="i"
        class="club-star"
        :style="{
          left: ((i * 37) % 91) + 4 + '%',
          top: ((i * 43) % 84) + 7 + '%',
          animationDelay: i * 0.37 + 's',
        }"
      />
      <span><Icon icon="lucide:ship" /> Vịnh Hachi</span>
      <div :key="current" class="landed">
        <Icon :icon="'lucide:' + icons[coast[current]!.kind]" />{{ coast[current]!.name
        }}<small v-if="coast[current]!.price"
          >{{
            owner(current) ? 'Thuê ' + rent(m, current) : 'Mua ' + coast[current]!.price
          }}
          xu</small
        >
      </div>
    </div>
    <button
      v-for="(cell, i) in cells"
      :key="i"
      class="coast-tile"
      :class="[coast[i]!.kind, { owned: !!owner(i), here: i === current }]"
      :style="{
        left: cell.x * 12.5 + '%',
        top: cell.y * 12.5 + '%',
        '--district': districts[coast[i]!.group],
        '--owner': colors[owner(i)?.color ?? 0]!.main,
      }"
      :aria-label="coast[i]!.name + (owner(i) ? ' · ' + owner(i)!.name : '')"
      @click="$emit('inspect', i)"
    >
      <template v-if="coast[i]!.price">
        <i><b v-for="j of m.lots[i]!.level" :key="j" /></i>
        <strong>{{ coast[i]!.name }}</strong>
        <span>{{ owner(i) ? '⌂ ' : '' }}{{ owner(i) ? rent(m, i) : coast[i]!.price }}</span>
        <em v-if="owner(i)">{{ m.lots[i]!.owner + 1 }}</em>
      </template>
      <template v-else>
        <Icon :icon="'lucide:' + icons[coast[i]!.kind]" />
        <strong>{{ coast[i]!.name }}</strong>
      </template>
    </button>
    <div
      v-for="t in tokens"
      :key="t.id"
      class="port-pawn"
      :class="{ ahead: m.turn === t.id }"
      :style="{
        left: t.x + '%',
        top: t.y + '%',
        '--c': t.c.main,
        '--low': t.c.dark,
        '--hl': t.c.light,
      }"
    >
      <b>{{ t.number }}</b>
    </div>
  </div>
</template>
<style scoped>
.coastal {
  position: relative;
  container-type: inline-size;
  width: 100%;
  height: 100%;
  border-radius: 3%;
  background: #dca353;
}
.bay {
  position: absolute;
  inset: 12.8%;
  overflow: hidden;
  border-radius: 2.5%;
  border: 0.62cqw solid #9d5d27;
  background: #199aa5;
  box-shadow: 0 0 0 0.25cqw #fff4b4;
  isolation: isolate;
  pointer-events: none;
}
.bay img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 51% 50%;
}
.bay:after {
  content: '';
  position: absolute;
  inset: 0;
  box-shadow: inset 0 0 3cqw #4b191d9c;
  background: linear-gradient(180deg, transparent 55%, #1036628c);
  z-index: 1;
}
.bay span,
.landed {
  position: absolute;
  z-index: 2;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 1.2cqw;
  white-space: nowrap;
  font-weight: 900;
}
.bay span {
  top: 3%;
  font-size: 2.2cqw;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  color: #fff7ba;
  background: #242151cf;
  border: 1px solid #ffec9e;
  padding: 0.75cqw 2.4cqw;
  border-radius: 30px;
}
.landed {
  bottom: 5%;
  padding: 1.3cqw 2.8cqw;
  background: #181e50ed;
  border: 0.4cqw solid #ffde79;
  border-radius: 2.4cqw;
  box-shadow: 0 4px 0 #16144170;
  font-size: 3.5cqw;
  animation: port-rise 0.22s ease-out;
}
.landed small {
  font-size: 2.4cqw;
  color: #ffe079;
}
.coast-tile {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45cqw;
  line-height: 1.18;
  padding: 0.5cqw 0.25cqw;
  margin: 0.22%;
  width: 12.06%;
  height: 12.06%;
  border-radius: 1.48cqw;
  box-shadow:
    inset 0 0.33cqw #fff9,
    inset 0 -0.5cqw #5d301a34,
    0 0.2cqw 0.3cqw #76360b78;
  color: #32204a;
  font-size: 1.94cqw;
  background: linear-gradient(#fffdf1, #ffe9b9);
  transition: filter 0.15s;
}
.coast-tile i {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 22%;
  background: var(--district);
  border-radius: 1.48cqw 1.48cqw 0 0;
  box-shadow: inset 0 -0.3cqw #0002;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25cqw;
}
.coast-tile b {
  width: 1.65cqw;
  height: 1.64cqw;
  clip-path: polygon(50% 0, 100% 45%, 86% 45%, 86% 100%, 14% 100%, 14% 45%, 0 45%);
  background: #fffceb;
}
.coast-tile em {
  position: absolute;
  top: -0.12cqw;
  right: -0.05cqw;
  padding-top: 0.06cqw;
  border-radius: 50%;
  font-size: 1.6cqw;
  width: 2.8cqw;
  height: 2.8cqw;
  color: white;
  background: var(--owner);
  border: 0.24cqw solid white;
  font-style: normal;
  text-shadow: 0 1px 2px #222;
  font-weight: bold;
}
.coast-tile.lot {
  padding-top: 2.5cqw;
}
.coast-tile span {
  font-size: 1.82cqw;
  font-weight: 900;
  color: #8a4a13;
}
.coast-tile.owned {
  outline: 0.55cqw solid var(--owner);
  outline-offset: -0.5cqw;
}
.coast-tile.here {
  z-index: 1;
  outline: 0.65cqw solid #fff;
  box-shadow:
    0 0 0 1.1cqw #ffc039,
    0 0 3.6cqw 1.3cqw #ffda55;
  outline-offset: -0.22cqw;
}
.coast-tile:hover {
  filter: brightness(1.08);
  z-index: 3;
}
.coast-tile svg {
  font-size: 4.3cqw;
  filter: drop-shadow(0 0.2cqw 0.1cqw #54204338);
  stroke-width: 2.5;
}
.coast-tile.market {
  background: linear-gradient(#c4f9d1, #60d8bb);
  color: #144a53;
}
.coast-tile.park {
  background: linear-gradient(#ffe0f7, #f398c3);
  color: #871e67;
}
.coast-tile.port,
.coast-tile.boat {
  background: linear-gradient(#bbfbff, #6ac5f8);
  color: #184c8e;
}
.coast-tile.tax {
  background: linear-gradient(#f0e9ff, #c6aefa);
  color: #593497;
}
.coast-tile.gift {
  background: linear-gradient(#fff890, #ffbc43);
  color: #a4440e;
}
.port-pawn {
  position: absolute;
  pointer-events: none;
  transition:
    left var(--step) linear,
    top var(--step) linear;
  z-index: 4;
  width: 4.7cqw;
  height: 6.3cqw;
  transform: translate(-50%, -66%);
  filter: drop-shadow(0 0.5cqw 0.25cqw #29154a6b);
}
.port-pawn.ahead {
  z-index: 5;
  filter: drop-shadow(0 0 0.7cqw #fff);
}
.port-pawn:before,
.port-pawn:after,
.port-pawn b {
  content: '';
  position: absolute;
  inset: 32% 15% 8%;
  border-radius: 50% 50% 30% 30%;
  border: 0.3cqw solid var(--low);
  background: linear-gradient(90deg, var(--c), var(--hl), var(--c), var(--low));
}
.port-pawn:before {
  inset: auto 0 0;
  height: 27%;
  border-radius: 50%;
}
.port-pawn b {
  inset: 0 4% auto;
  height: 66%;
  line-height: 3.63cqw;
  font-weight: 900;
  border: 0.32cqw solid white;
  border-radius: 50%;
  text-align: center;
  color: white;
  text-shadow: 0 0.2cqw 0.3cqw var(--low);
  z-index: 1;
  background: radial-gradient(circle at 32% 16%, white 2%, var(--hl) 10%, var(--c) 32%, var(--low));
  font-size: 2.4cqw;
}
@keyframes port-rise {
  from {
    opacity: 0.4;
    transform: translate(-50%, 8px) scale(0.94);
  }
}
</style>
