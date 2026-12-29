<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import HorseBoard from './HorseBoard.vue'
import CityBoard from './CityBoard.vue'
import DiceTray from './DiceTray.vue'
import { coin, type useClub } from './club'
import {
  coast,
  colors,
  finished,
  gate,
  goal,
  inventory,
  maxRound,
  nextBid,
  partner,
  player,
  rent,
  value,
  type Match,
} from './engine'
const props = defineProps<{ m: Match; club: ReturnType<typeof useClub> }>()
defineEmits<{ inspect: [id: number] }>()
const { mover, manual, busy, decider, panel, dice, rolling, motion, act, primary, forced } =
  props.club
const city = computed(() => props.m.mode === 'city')
const current = computed(() => player(props.m))
const place = computed(() => coast[current.value.pos]!)
const holding = computed(() => inventory(props.m, decider.value))
const canRoll = computed(() => manual.value && props.m.phase === 'roll')
const deal = computed(() => ['offer', 'auction'].includes(props.m.phase))
const bid = computed(() => props.m.phase === 'auction')
const cost = computed(() => (bid.value ? nextBid(props.m) : place.value.price))
const pair = computed(() => props.m.lots[partner(current.value.pos)]?.owner === decider.value)
const rewards = ref<string[]>([])
const transition = ref(0)
watch(
  () => props.m,
  (now, last) => {
    transition.value++
    rewards.value = now.players.map((p, i) => {
      const before = last.players[i]
      if (!before || !now.dice.length) return ''
      if (city.value) {
        const delta = p.money - before.money
        return delta ? (delta > 0 ? '+' : '') + coin(delta) + ' xu' : ''
      }
      if (p.captures > before.captures) return 'Đá ngựa!'
      if (finished(now, p) > finished(last, before)) return 'Về đích!'
      if (p.horses.some((n, j) => n === 0 && before.horses[j] === -1)) return 'Xuất phát!'
      return ''
    })
  },
)
const headline = computed(() => {
  const m = props.m
  if (m.phase === 'done') return 'Kết thúc ván'
  if (mover.value.bot) return mover.value.name + ' đang chơi'
  if (rolling.value) return 'Đang tung…'
  if (busy.value || forced.value) return 'Đang đi…'
  if (m.phase === 'auction') return 'Đấu giá'
  if (m.phase === 'debt') return 'Trả nợ'
  if (m.phase === 'offer') return place.value.name
  if (m.phase === 'move') return 'Chọn ngựa'
  return mover.value.name === 'Bạn' ? 'Lượt của bạn' : 'Lượt của ' + mover.value.name
})
const prompt = computed(() => {
  const m = props.m
  if (busy.value || forced.value || mover.value.bot) return ''
  if (m.phase === 'debt') return 'Còn thiếu ' + coin(m.debt!.amount - current.value.money) + ' xu.'
  if (m.phase === 'move') return 'Chọn ngựa có số hoặc ô có chấm.'
  if (m.phase === 'auction') {
    const sale = m.sale!
    return (
      place.value.name +
      ' · ' +
      (sale.leader === -1
        ? 'Giá gốc ' + place.value.price + ' xu'
        : m.players[sale.leader]!.name + ' trả ' + sale.bid + ' xu')
    )
  }
  if (m.phase === 'offer')
    return (
      'Thuê ' +
      rent(m, current.value.pos, 0, m.turn) +
      ' xu' +
      (pair.value ? ' · Đủ cặp +50%' : ' · Cặp ' + coast[partner(current.value.pos)]!.name)
    )
  if (city.value)
    return holding.value.length && !m.built
      ? 'Chọn đất của bạn để xây trước khi tung.'
      : 'Dẫn đầu tổng tài sản để thắng.'
  if (mover.value.horses.every((n) => n < 0 || n === goal)) return 'Tung 1 hoặc 6 để xuất ngựa.'
  if (!m.quick && mover.value.horses.some((h) => h >= gate && h < goal))
    return 'Tung đúng số bậc để vào chuồng.'
  return m.quick ? 'Đưa cả hai ngựa về bậc 6.' : 'Đưa ngựa về các bậc 3, 4, 5 và 6.'
})
</script>
<template>
  <div class="club-table">
    <div class="playing-board" :class="{ harbor: city }">
      <CityBoard v-if="city" :m="m" :motion="motion" @inspect="$emit('inspect', $event)" />
      <HorseBoard
        v-else
        :m="m"
        :motion="motion"
        :available="manual"
        @move="act({ type: 'move', id: $event })"
      />
    </div>
    <div class="turn-side">
      <section class="roster" aria-label="Điểm hiện tại">
        <div class="roster-label">
          <span>Vòng {{ m.round }} / {{ maxRound(m) }}</span
          ><span>{{ m.quick ? 'Ván nhanh' : city ? 'Ván dài' : 'Truyền thống' }}</span>
        </div>
        <div
          v-for="(p, i) of m.players"
          :key="i"
          class="seat-row"
          :class="{ active: i === decider, out: p.out }"
          :style="{
            '--team': colors[p.color]!.main,
            '--deep': colors[p.color]!.dark,
            '--pale': colors[p.color]!.light,
          }"
        >
          <div
            v-if="rewards[i]"
            :key="transition"
            aria-hidden="true"
            class="seat-reward"
            :class="{ cost: rewards[i]?.startsWith('-') }"
          >
            {{ rewards[i] }}
          </div>
          <span v-if="!city" class="pony" :class="'pony-' + p.color" />
          <span v-else class="player-disc">{{ i + 1 }}</span>
          <div class="player-meta">
            <strong>{{ p.name }} <Icon v-if="p.bot" icon="lucide:bot" /></strong>
            <small v-if="city && !p.out">Tài sản {{ coin(value(m, i)) }}</small>
          </div>
          <span v-if="p.out">Phá sản</span>
          <span v-else-if="city" class="cash">{{ coin(p.money) }} <small>xu</small></span>
          <span v-else class="arrived"
            ><Icon icon="lucide:flag" />{{ finished(m, p) }} / {{ p.horses.length }}</span
          >
        </div>
      </section>
      <section class="decision">
        <div class="turn-title" role="status">
          <h1>{{ headline }}</h1>
          <p v-if="prompt">{{ prompt }}</p>
        </div>
        <button
          :disabled="!canRoll"
          class="toss"
          :title="canRoll ? 'Tung xúc xắc' : ''"
          :aria-label="
            canRoll ? 'Tung bằng xúc xắc' : rolling ? 'Đang tung' : 'Xúc xắc ' + dice.join(' và ')
          "
          @click="primary"
        >
          <DiceTray :values="dice" :count="city ? 2 : 1" :rolling="rolling" />
        </button>
        <div class="turn-controls">
          <template v-if="manual">
            <template v-if="m.phase === 'roll'">
              <button class="roll-btn gloss" @click="primary">Tung xúc xắc<kbd>Space</kbd></button>
              <button v-if="city && holding.length" class="mini-action" @click="panel = 'manage'">
                Quản lý {{ holding.length }} ô đất
              </button>
            </template>
            <template v-else-if="deal">
              <button
                class="gloss purchase"
                :disabled="current.money < cost && !bid"
                @click="act({ type: bid ? 'bid' : 'buy' })"
              >
                {{
                  current.money < cost && !bid
                    ? 'Không đủ xu'
                    : (bid ? 'Trả ' : 'Mua · ') + cost + ' xu'
                }}
              </button>
              <button class="mini-action decline" @click="act({ type: bid ? 'pass' : 'skip' })">
                {{ bid ? 'Bỏ qua' : 'Đưa ra đấu giá' }}
              </button>
            </template>
            <button v-else-if="m.phase === 'debt'" class="gloss" @click="panel = 'manage'">
              Chọn đất để bán
            </button>
            <div v-else-if="m.phase === 'move'" class="choice-caption">
              <Icon icon="lucide:arrow-left" /><span>{{
                dice[0] === 1 || dice[0] === 6 ? 'Đi xong được tung tiếp' : 'Tiến ' + dice[0] + ' ô'
              }}</span>
            </div>
          </template>
          <div v-else class="turn-preview">
            {{
              motion && city
                ? coast[motion.step]!.name
                : forced
                  ? 'Tự đi nước duy nhất'
                  : !rolling && dice.length
                    ? 'Tung được ' + dice.reduce((a, b) => a + b, 0)
                    : ''
            }}
          </div>
        </div>
      </section>
      <button class="turn-log" aria-label="Xem nhật ký ván này" @click="panel = 'history'">
        <Icon icon="lucide:history" /><span :key="m.log[0]">{{ m.log[0] }}</span>
      </button>
    </div>
  </div>
</template>
