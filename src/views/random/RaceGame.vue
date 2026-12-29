<script setup lang="ts">
import ShareResult from './ShareResult.vue'
import { computed, ref, onMounted, nextTick } from 'vue'
import { useStorage } from '@vueuse/core'
import { race } from './arena'
import { species, portrait, sheets } from './runners'
import { countdown, durations, fieldHeight } from './raceMotion'
import { tone, usePlay } from './play'
import { color } from './engine'
const props = defineProps<{ entries: string[]; exclude: boolean }>()
const emit = defineEmits<{ result: [string]; back: [] }>()
const { busy, paused, skip, play } = usePlay((s) => emit('result', s))
const seconds = useStorage('random.derby.seconds', 15)
if (!durations.includes(seconds.value)) seconds.value = 15
const team = ref(props.entries.map((name, index) => ({ name, id: index, animal: index })))
const order = ref<number[]>([])
const finished = ref<number[]>([])
const wins = ref<string[]>([])
const winner = computed(() => team.value[order.value[0] ?? -1])
const done = computed(() => !!winner.value && props.exclude && team.value.length <= 2)
const canvas = ref<HTMLCanvasElement>()
const stadium = ref<HTMLImageElement>()
const dialog = ref<HTMLDialogElement>()
const ready = ref(false),
  failed = ref(false),
  loading = ref(false)
const ranking = ref(false)
const editing = ref(-1)
const crossed = ref(0),
  countIn = ref(0)
const remaining = ref(seconds.value)
const height = computed(() => fieldHeight(team.value.length))
const art = sheets.map(() => new Image())
const bar = ref<HTMLElement>()
function build() {
  const scene = race(
    team.value.map((p) => p.name),
    art,
    team.value.map((p) => p.animal),
    seconds.value,
  )
  const c = canvas.value!.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  scene.paint(c, 0)
  stadium.value!.style.transform = ''
  return { scene, c }
}
async function load() {
  failed.value = false
  try {
    await Promise.all(
      art.map((im, i) => {
        im.src = sheets[i]!
        return im.decode()
      }),
    )
    if (!canvas.value) return
    build()
    ready.value = true
  } catch {
    failed.value = true
  }
}
onMounted(load)
function open(results = false) {
  editing.value = -1
  ranking.value = results
  dialog.value?.showModal()
}
function change(animal: number) {
  team.value[editing.value]!.animal = animal
  editing.value = -1
  if (ready.value && !winner.value) build()
  tone()
}
function run() {
  if (!ready.value || busy.value || done.value || loading.value) return
  loading.value = true
  if (props.exclude && winner.value) team.value.splice(order.value[0]!, 1)
  crossed.value = 0
  countIn.value = 3
  order.value = []
  remaining.value = seconds.value
  nextTick(() => {
    loading.value = false
    if (!canvas.value) return
    const { scene, c } = build()
    const duration = seconds.value
    let beat = 0
    play(
      duration * 1000,
      (p) => {
        const elapsed = duration * p
        const tick = Math.min(3, Math.floor((elapsed / countdown) * 3))
        if (tick !== beat) {
          tone(tick === 3 ? 970 : 480, 0.13)
          beat = tick
        }
        countIn.value = 3 - tick
        crossed.value = scene.paint(c, p)
        stadium.value!.style.transform =
          'translate3d(' +
          -18 * Math.max(0, (elapsed - countdown) / (duration - countdown)) +
          '%,0,0)'
        bar.value!.style.transform = 'scaleX(' + p + ')'
        remaining.value = Math.ceil(duration - elapsed)
      },
      () => {
        finished.value = team.value.map((p) => p.animal)
        order.value = scene.order
        const name = team.value[scene.order[0]!]!.name
        wins.value.push(name)
        return name
      },
    )
  })
}
</script>
<template>
  <div class="arena derby" :style="{ '--ratio': height / 360 + 0.412 }">
    <div class="stadium">
      <img ref="stadium" src="/random/stands.webp" alt="" />
      <div v-if="!winner" class="clock">
        <span v-if="busy && crossed">{{ crossed }}/{{ team.length }} về đích · </span
        >{{ busy ? remaining : seconds }}s
      </div>
      <button v-else class="champion" @click="open(true)" aria-haspopup="dialog">
        <i class="loot item8" /><span>{{ winner.name }}</span> ›
      </button>
    </div>
    <div class="course">
      <div v-if="countIn" class="count-in" :key="countIn">{{ countIn }}</div>
      <div v-if="winner" class="podium" aria-label="Bục xếp hạng">
        <div
          v-for="(id, rank) in order.slice(0, 3)"
          :key="id"
          class="place"
          :class="'place-' + rank"
        >
          <span :title="team[id]!.name">{{ team[id]!.name }}</span>
          <i :style="portrait(finished[id]!)" />
          <b>{{ rank + 1 }}</b>
        </div>
      </div>
      <canvas ref="canvas" width="720" :height="height * 2" aria-label="Đường đua" />
    </div>
    <img src="/random/fence.webp" class="stands" alt="" />
    <div v-if="winner" class="confetti" aria-hidden="true">
      <i
        v-for="j in 32"
        :key="j"
        :style="{
          left: ((j * 47) % 100) + '%',
          background: color(j),
          animationDelay: (j % 7) * 0.07 + 's',
          animationDuration: 1 + (j % 5) * 0.22 + 's',
        }"
      />
    </div>
    <div class="meter" v-show="busy"><i ref="bar" /></div>
  </div>
  <div class="race-controls">
    <div v-if="failed" role="alert">
      Chưa tải được hình thú. <button @click="load">Thử lại</button>
    </div>
    <div v-else-if="busy" class="actions">
      <button @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button>
      <button @click="skip">Xem kết quả</button>
    </div>
    <div v-else class="actions">
      <button v-if="winner" aria-haspopup="dialog" @click="open(true)">Xếp hạng</button>
      <button v-if="!done" aria-haspopup="dialog" @click="open()">
        {{ winner ? 'Cài đặt' : 'Chọn thú · ' + seconds + 's' }}
      </button>
      <button v-if="done" @click="emit('back')">Đổi danh sách</button>
      <button v-else class="go" :disabled="!ready || loading" @click="run">
        {{ !ready ? 'Đang tải…' : winner ? 'Đua lại' : 'Đua ngay' }}
      </button>
    </div>
    <div class="sr-only" role="status">{{ winner ? winner.name + ' về nhất' : '' }}</div>
  </div>
  <dialog
    class="race-settings"
    ref="dialog"
    aria-labelledby="race-title"
    @click.self="dialog?.close()"
  >
    <section>
      <div class="line">
        <button v-if="editing >= 0" aria-label="Trở lại" @click="editing = -1">←</button>
        <h2 id="race-title">
          {{ ranking ? 'Xếp hạng' : editing >= 0 ? 'Chọn thú' : 'Cài đặt đua thú' }}
        </h2>
        <button @click="dialog?.close()" aria-label="Đóng">×</button>
      </div>
      <template v-if="ranking">
        <div class="rows">
          <div v-for="(id, i) in order" :key="id" class="racer" :class="{ gold: i === 0 }">
            <b>{{ i + 1 }}</b
            ><i :style="portrait(finished[id]!)" /><span>{{ team[id]!.name }}</span>
          </div>
          <ShareResult title="Đua thú" :names="order.map((i) => team[i]!.name)" />
          <p v-if="done">Còn lại {{ team[order[1]!]!.name }}</p>
          <details v-if="wins.length > 1">
            <summary>Đã thắng ({{ wins.length }})</summary>
            <p v-for="(s, i) in wins" :key="i">{{ i + 1 }}. {{ s }}</p>
          </details>
        </div>
      </template>
      <template v-else-if="editing >= 0">
        <strong>{{ team[editing]!.name }}</strong>
        <div class="rows picker">
          <button
            v-for="(s, i) in species"
            :key="s"
            :aria-pressed="team[editing]!.animal === i"
            @click="change(i)"
          >
            <i :style="portrait(i)" />{{ s }}
          </button>
        </div>
      </template>
      <template v-else>
        <div class="actions">
          <button
            v-for="d in durations"
            :key="d"
            :aria-pressed="seconds === d"
            @click="seconds = d"
          >
            {{ d }}s
          </button>
        </div>
        <small>Thời gian gồm cả đếm ngược. Chạm vào tên để đổi thú.</small>
        <div class="rows">
          <button
            v-for="(p, i) in team"
            :key="p.id"
            class="racer"
            :disabled="exclude && winner === p"
            @click="editing = i"
          >
            <i :style="portrait(p.animal)" /><span
              >{{ p.name
              }}<small>{{ exclude && winner === p ? 'Đã thắng' : species[p.animal] }}</small></span
            >
            ›
          </button>
        </div>
        <div class="actions">
          <button @click="emit('back')">Đổi danh sách</button>
          <button class="go" @click="dialog?.close()">Xong</button>
        </div>
      </template>
    </section>
  </dialog>
</template>
<style scoped>
.random .shell .arena.derby {
  width: min(100%, max(255px, calc((100dvh - 202px) / var(--ratio))));
  background: #ffbd77;
}
.course {
  position: relative;
  container-type: inline-size;
}
.course canvas {
  display: block;
  width: 100%;
}
.count-in {
  position: absolute;
  top: -22cqw;
  left: 50%;
  translate: -50%;
  width: 19cqw;
  line-height: 19cqw;
  text-align: center;
  border-radius: 50%;
  font-weight: 900;
  font-size: 13cqw;
  background: #301348ef;
  color: #ffdf62;
  animation: arc-in 0.22s both;
}
.podium {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: end;
  justify-content: center;
  padding: 0 2%;
  background: radial-gradient(ellipse at 50% 60%, #fffcd7, #ffce80 65%, #f29459);
  box-shadow: inset 0 5px #a04e443b;
}
.place {
  width: 32%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: end;
  flex-direction: column;
  animation: arc-in 0.42s backwards;
}
.place span {
  z-index: 1;
  max-width: 98%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #382053;
  color: white;
  padding: 1cqw 2cqw;
  font-size: 4cqw;
  font-weight: 800;
  border-radius: 2cqw;
}
.place i {
  display: block;
  width: 24cqw;
  height: 24cqw;
}
.place b {
  width: 100%;
  height: 27%;
  border: 1cqw solid #482554;
  border-bottom: none;
  border-radius: 3cqw 3cqw 0 0;
  box-shadow:
    inset 0 1.5cqw #ffffff88,
    inset 0 -3cqw #65306133;
  font-size: 10cqw;
  line-height: 1.65;
  text-align: center;
  color: #402045;
  background: linear-gradient(#f6fcff, #9fb3df);
}
.place-0 {
  order: 2;
  z-index: 1;
}
.place-0 b {
  height: 37%;
  background: linear-gradient(#fff890, #ffab25);
}
.place-0 i {
  width: 28cqw;
  height: 28cqw;
}
.place-1 {
  order: 1;
}
.place-2 {
  order: 3;
}
.place-2 b {
  height: 21%;
  background: linear-gradient(#ffcb90, #de754a);
}

.stadium {
  position: relative;
  background: #8fd6fc;
}
.stadium .clock,
.random .champion {
  position: absolute;
  right: 8px;
  top: 8px;
  background: #271445df;
  color: #fff6cc;
  border: 2px solid #ffdb73;
  border-radius: 14px;
  font-weight: 850;
  line-height: 1;
  padding: 6px 10px;
  font-size: 14px;
}
.random .champion {
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  width: max-content;
  max-width: 92%;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: clamp(15px, 4vw, 21px);
  padding: 4px 12px;
  box-shadow: 0 3px #763659;
  animation: arc-in 0.35s both;
}
.champion span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.champion i {
  width: 30px;
}
.meter {
  position: absolute;
  inset: auto 0 0;
  height: 6px;
  background: #2e184e;
}
.meter i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ff9639, #ffee6f);
  transform-origin: left;
  transform: scaleX(0);
}
.random .shell:has(.derby) > .race-controls {
  width: 100%;
  margin: 0;
}
.random .race-controls button,
.random .race-settings button {
  padding: 6px;
  font-size: clamp(14px, 4vw, 16px);
}
.random .race-controls .go {
  font-size: 18px;
}
.random dialog.race-settings {
  max-height: 90dvh;
  padding: 0;
  overflow: hidden;
}
.race-settings section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 88dvh;
  padding: 16px;
}
.rows,
.race-settings strong {
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
.race-settings strong {
  max-height: 15dvh;
}
.race-settings .line button {
  width: 42px;
}
.random .racer {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  background: #f9f5ff;
  border: 1px solid #e4d8f4;
  border-radius: 14px;
  padding: 6px 10px;
  text-align: left;
  margin-bottom: 5px;
}
.racer span {
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
}
.racer small {
  display: block;
}
.racer i,
.picker i {
  display: block;
  aspect-ratio: 1;
  width: 52px;
  flex: none;
}
.racer.gold {
  background: #ffedab;
}
.picker {
  grid-auto-rows: max-content;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.picker i {
  width: min(100%, 75px);
  margin: auto;
}
.random .picker button {
  height: auto;
  min-height: max-content;
  padding: 5px 2px;
  font-size: clamp(12px, 3.5vw, 14px);
  background: #faf6ff;
}
.random .race-settings [aria-pressed='true'] {
  background: #6b32cd;
  color: white;
  box-shadow: inset 0 -3px #46158e;
}
</style>
