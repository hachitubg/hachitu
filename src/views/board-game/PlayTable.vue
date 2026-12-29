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
  legalMoves,
  nextBid,
  player,
  rent,
  value,
  faces,
  type Match,
  type Move,
} from './engine'
const props = defineProps<{ m: Match; club: ReturnType<typeof useClub> }>()
defineEmits<{ inspect: [id: number] }>()
const { mover, manual, busy, decider, panel, dice, rolling, motion, act } = props.club
const city = computed(() => props.m.mode === 'city')
const active = computed(() => mover.value!)
const current = computed(() => player(props.m))
const place = computed(() => coast[current.value.pos]!)
const moves = computed(() => legalMoves(props.m))
const holding = computed(() => inventory(props.m, decider.value))
const preview = ref<number>()
const rewards = ref<string[]>([])
const transition = ref(0)
watch(
  () => props.m,
  (now, last) => {
    preview.value = undefined
    transition.value++
    rewards.value = now.players.map((p, i) => {
      const before = last.players[i]!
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
function describe(move: Move) {
  if (move.knock) return 'Đá ngựa · ' + props.m.players[move.knock.seat]!.name
  if (move.from < 0) return 'Xuất phát'
  if (move.dest === goal) return 'Về đích!'
  if (move.dest > gate) return 'Lên bậc ' + (move.dest - gate)
  if (move.dest === gate) return 'Tới cửa chuồng'
  return 'Tiến ' + faces(props.m) + ' ô'
}
const headline = computed(() => {
  if (props.m.phase === 'done') return 'Kết thúc ván'
  if (rolling.value) return 'Đang tung…'
  if (busy.value) return 'Đang di chuyển…'
  if (props.m.phase === 'auction') return 'Đấu giá'
  if (active.value.bot) return active.value.name + ' đang chơi'
  if (props.m.phase === 'debt') return 'Cần trả nợ'
  if (props.m.phase === 'offer') return 'Đất chưa có chủ'
  if (props.m.phase === 'move') return 'Chọn ngựa'
  return active.value.name === 'Bạn' ? 'Đến lượt bạn' : 'Lượt của ' + active.value.name
})
const info = computed(() => {
  const m = props.m
  if (m.phase === 'auction')
    return m.sale?.leader === -1
      ? 'Phiên đấu giá mới'
      : m.players[m.sale!.leader]!.name + ' đang dẫn với ' + coin(m.sale!.bid) + ' xu'
  if (m.phase === 'offer') return 'Tiền thuê ' + rent(m, current.value.pos) + ' xu mỗi lần'
  if (m.phase === 'debt') return 'Bán đất để trả ' + coin(m.debt!.amount) + ' xu.'
  if (active.value.bot) return 'Máy đang tính nước đi…'
  if (m.phase === 'move')
    return moves.value.length === 1
      ? 'Chọn ngựa đang phát sáng.'
      : 'Chọn ngựa sáng trên bàn hoặc bên dưới.'
  if (city.value)
    return holding.value.length && !m.built
      ? 'Có thể nâng cấp đất trước khi tung.'
      : 'Tung hai xúc xắc để di chuyển.'
  if (active.value.horses.every((v) => v < 0 || v === goal)) return 'Tung 1 hoặc 6 để xuất ngựa.'
  return 'Tung 1 hoặc 6 được thêm lượt.'
})
</script>
<template>
  <div class="club-table">
    <aside class="club-left">
      <section class="glass roster">
        <h3><Icon icon="lucide:users" /> Người chơi</h3>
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
          <div class="seat-medal">{{ i + 1 }}</div>
          <div class="player-meta">
            <strong
              >{{ p.name }} <Icon v-if="p.bot" icon="lucide:bot" /><i v-if="i === decider"
            /></strong>
            <span v-if="p.out">Phá sản</span>
            <template v-else-if="city">
              <span class="cash"
                >{{ coin(p.money) }} xu <small>· {{ inventory(m, i).length }} đất</small></span
              >
              <small class="worth">Tài sản {{ coin(value(m, i)) }}</small>
            </template>
            <template v-else>
              <span
                ><Icon icon="lucide:flag" /> {{ finished(m, p) }}/{{ p.horses.length }}
                <small>· Đá {{ p.captures }} lần</small></span
              >
              <div class="race-progress">
                <i v-for="(v, j) of p.horses" :key="j"
                  ><b :style="{ width: ((v + 1) / (goal + 1)) * 100 + '%' }"
                /></i>
              </div>
            </template>
          </div>
        </div>
      </section>
      <button class="glass turn-log" @click="panel = 'history'">
        <span><Icon icon="lucide:history" /> Nhật ký <Icon icon="lucide:chevron-right" /></span>
        <small v-for="(line, i) of m.log.slice(0, 3)" :key="i">{{ line }}</small>
      </button>
    </aside>
    <div class="playing-board" :class="{ harbor: city }">
      <CityBoard v-if="city" :m="m" :motion="motion" @inspect="$emit('inspect', $event)" />
      <HorseBoard
        v-else
        :m="m"
        :motion="motion"
        :manual="manual"
        :preview="preview"
        @move="act({ type: 'move', id: $event })"
      />
    </div>
    <aside class="club-right">
      <section class="turn-box glass" :style="{ '--team': colors[active.color]!.main }">
        <div class="turn-top">
          <div class="turn-name">
            <span>{{ active.name }} <Icon v-if="active.bot" icon="lucide:bot" /></span>
            <h2>{{ headline }}</h2>
          </div>
          <DiceTray :values="dice" :count="city ? 2 : 1" :rolling="rolling" />
        </div>
        <div class="turn-choices">
          <b v-if="m.phase === 'offer' || m.phase === 'auction'" class="offer-name"
            >{{ place.name }} · {{ place.price }} xu</b
          >
          <p v-if="!busy">{{ info }}</p>
          <template v-if="manual">
            <template v-if="m.phase === 'roll'">
              <button class="gloss roll-btn" @click="act({ type: 'roll' })">
                <Icon icon="lucide:dices" /> Tung xúc xắc
              </button>
              <button v-if="city && holding.length" class="sub-act" @click="panel = 'manage'">
                <Icon icon="lucide:building-2" />Quản lý {{ holding.length }} ô đất
              </button>
              <div v-else class="key-help"><kbd>Space</kbd> để tung</div>
            </template>
            <template v-else-if="m.phase === 'move'">
              <button
                v-for="move in moves"
                :key="move.id"
                class="horse-pick"
                :class="{ capture: move.knock }"
                @pointerenter="preview = move.id"
                @pointerleave="preview = undefined"
                @focus="preview = move.id"
                @blur="preview = undefined"
                @click="act({ type: 'move', id: move.id })"
              >
                <kbd>{{ move.id + 1 }}</kbd
                ><span
                  >Ngựa {{ move.id + 1 }}<small>{{ describe(move) }}</small></span
                ><Icon icon="lucide:chevron-right" />
              </button>
            </template>
            <template v-else-if="m.phase === 'offer'">
              <button
                class="gloss"
                :disabled="current.money < place.price"
                @click="act({ type: 'buy' })"
              >
                {{ current.money < place.price ? 'Không đủ xu' : 'Mua · ' + place.price + ' xu' }}
              </button>
              <button class="sub-act" @click="act({ type: 'skip' })">Nhường đấu giá</button>
            </template>
            <template v-else-if="m.phase === 'auction'">
              <button class="gloss" @click="act({ type: 'bid' })">
                <Icon icon="lucide:gavel" /> Trả {{ nextBid(m) }} xu
              </button>
              <button class="sub-act" @click="act({ type: 'pass' })">Bỏ qua</button>
            </template>
            <button v-else-if="m.phase === 'debt'" class="gloss" @click="panel = 'manage'">
              Chọn đất để bán
            </button>
          </template>
          <div v-else class="club-thinking"><i /><i /><i /></div>
        </div>
      </section>
      <button class="mobile-log glass" @click="panel = 'history'">
        <Icon icon="lucide:history" /> {{ m.log[0] }}
      </button>
      <div class="goal-note glass">
        <Icon icon="lucide:trophy" /><span>{{
          city
            ? 'Dẫn đầu tổng tài sản khi hết vòng hoặc trụ lại cuối cùng.'
            : m.quick
              ? 'Đưa cả hai ngựa về đúng bậc 6 trước đối thủ.'
              : 'Đưa bốn ngựa lên các bậc 3, 4, 5 và 6.'
        }}</span>
      </div>
    </aside>
    <div class="sr-only" role="status">{{ m.log[0] }} {{ headline }}. {{ info }}</div>
  </div>
</template>
