<script setup lang="ts">
import HachiBay from './HachiBay.vue'
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { coast, colors, districts, player, rent, type Match, type Place } from './engine'
import type { Motion } from './club'
const props = defineProps<{ m: Match; motion?: Motion }>()
const emit = defineEmits<{ inspect: [id: number] }>()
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
const hover = ref<number>()
function inspect(i: number) {
  hover.value = undefined
  emit('inspect', i)
}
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
    // Park pawns on the inside edge, leaving town names and prices legible.
    const across = cell.y === 0 || cell.y === 7
    const corner = cell.x === 0 || cell.x === 7
    const row = corner ? (cell.y === 0 ? 5.7 : 91.3) : cell.y === 0 ? 15.65 : 87.35
    const x = across ? cell.x * 12.5 + 6.25 + shift : cell.x === 0 ? 12.95 : 87.05
    const y = across ? row - (index % 2) * 0.7 : cell.y * 12.5 + 7.3 + shift
    return [
      {
        id,
        name: p.name,
        number: id + 1,
        x,
        y,
        c,
      },
    ]
  })
})
</script>
<template>
  <div class="coastal">
    <div class="bay">
      <HachiBay />
      <div v-if="hover !== undefined && !motion" class="preview-lot">
        <strong>{{ coast[hover]!.name }}</strong>
        <span v-if="coast[hover]!.price">{{
          owner(hover)
            ? owner(hover)!.name + ' · Thuê ' + rent(m, hover) + ' xu'
            : 'Mua ' + coast[hover]!.price + ' · Thuê ' + rent(m, hover) + ' xu'
        }}</span>
        <span v-else>Chọn ô để xem quy tắc</span>
      </div>
    </div>
    <button
      v-for="(cell, i) in cells"
      :key="i"
      class="coast-tile"
      :class="[coast[i]!.kind, { here: i === current, owned: !!owner(i) }]"
      :style="{
        left: cell.x * 12.5 + '%',
        top: cell.y * 12.5 + '%',
        '--district': districts[coast[i]!.group],
        '--owner': colors[owner(i)?.color ?? 0]!.main,
      }"
      :aria-label="coast[i]!.name + (owner(i) ? ' · ' + owner(i)!.name : '')"
      @pointerenter="hover = $event.pointerType === 'mouse' ? i : undefined"
      @pointerleave="hover = undefined"
      @focus="hover = ($event.target as HTMLElement)?.matches(':focus-visible') ? i : undefined"
      @blur="hover = undefined"
      @click="inspect(i)"
    >
      <template v-if="coast[i]!.price">
        <i><b v-for="j of m.lots[i]!.level" :key="j" /></i>
        <strong>{{ coast[i]!.name }}</strong>
        <span>{{ owner(i) ? rent(m, i) : coast[i]!.price }}</span>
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
  border-radius: 2%;
  background: #cfbc9a;
}
.bay {
  position: absolute;
  inset: 12.75%;
  overflow: hidden;
  border-radius: 1.45cqw;
  isolation: isolate;
}
.bay:after {
  content: '';
  position: absolute;
  inset: 0;
  box-shadow:
    inset 0 0 1.6cqw #1b413847,
    inset 0 0 0 0.25cqw #243d3240;
  border-radius: inherit;
}
.preview-lot {
  position: absolute;
  bottom: 5%;
  left: 50%;
  transform: translateX(-50%);
  background: #fffaf0;
  color: #193d36;
  min-width: 53%;
  max-width: 94%;
  text-align: center;
  padding: 1.2cqw 3.5cqw;
  box-shadow: 0 3px 10px #16352a48;
  border-radius: 1.4cqw;
  white-space: nowrap;
  font-size: 2.2cqw;
}
.preview-lot strong {
  display: block;
  font-size: 2.65cqw;
}
.coast-tile {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.53cqw;
  line-height: 1.18;
  margin: 0.17%;
  width: 12.16%;
  height: 12.16%;
  border-radius: 0.98cqw;
  box-shadow:
    inset 0 0.21cqw #fff9,
    inset 0 -0.33cqw #5d301a25;
  color: #303e37;
  font-size: 1.97cqw;
  background: #fff9e8;
}
.coast-tile i {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 21%;
  background: var(--district);
  border-radius: 0.98cqw 0.98cqw 0 0;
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
  top: -0.2cqw;
  right: -0.15cqw;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 1.7cqw;
  width: 2.96cqw;
  height: 2.96cqw;
  color: white;
  background: var(--owner);
  border: 0.23cqw solid #fffaf1;
  font-style: normal;
  font-weight: bold;
}
.coast-tile.lot {
  padding-top: 2.18cqw;
}
.coast-tile span {
  font-size: 1.9cqw;
  font-weight: 600;
  color: #716553;
  font-variant-numeric: tabular-nums;
}
.coast-tile.owned {
  outline: 0.55cqw solid var(--owner);
  outline-offset: -0.48cqw;
  background: color-mix(in srgb, var(--owner) 16%, #fffbed);
}
.coast-tile.here {
  z-index: 1;
  outline: 0.6cqw solid #dd8824;
  background: #ffecac;
  outline-offset: -0.48cqw;
}
.coast-tile:hover,
.coast-tile:focus-visible {
  outline: 0.5cqw solid #144d46;
  outline-offset: -0.4cqw;
  z-index: 3;
}
.coast-tile svg {
  font-size: 4.3cqw;
  stroke-width: 2.18;
}
.coast-tile.market,
.coast-tile.park {
  background: #d9ebce;
  color: #215649;
}
.coast-tile.port,
.coast-tile.boat {
  background: #c6e6e5;
  color: #185563;
}
.coast-tile.tax {
  color: #904638;
  background: #fae3d4;
}
.coast-tile.gift {
  background: #f9df9d;
  color: #96581f;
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
</style>
