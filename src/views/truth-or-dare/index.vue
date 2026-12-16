<script setup lang="ts">
import { computed, ref, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useScriptTag, useClipboard } from '@vueuse/core'
import { io } from 'socket.io-client'
import PixelIcon from '@/components/home/PixelIcon.vue'
import {
  addPlayer,
  removePlayer,
  createGame,
  play,
  decks,
  type Game,
  type Action,
} from '../../../server/truth/game.mjs'

const route = useRoute()
const code = ref(String(route.query.room ?? '').slice(0, 6))
const modes = ['Chung máy', 'Tạo phòng', 'Vào phòng']
const mode = ref(code.value ? 2 : 0)
const local = ref(createGame([0]))
const selected = ref([0])
const name = ref('')
const error = ref('')
const pending = ref(false)
const connected = ref(false)
const online = ref<Game & { me: number; code: string }>()
const game = computed(() => online.value ?? local.value)
const host = computed(() => !online.value || online.value.me === 0)
const canPlay = computed(
  () => !online.value || (connected.value && (host.value || online.value.me === game.value.turn)),
)
const current = computed(() => game.value.players[game.value.turn])
const count = computed(() =>
  selected.value.reduce((n, i) => n + decks[i]!.truth.length + decks[i]!.dare.length, 0),
)
const invite = computed(() =>
  online.value ? location.origin + route.path + '?room=' + online.value.code : '',
)
const { copy, copied } = useClipboard({ legacy: true })
const qr = ref('')
type QR = {
  addData: (value: string) => void
  make: () => void
  createDataURL: (size: number, margin: number) => string
}
function renderQr() {
  qr.value = ''
  const factory = (window as Window & { qrcode?: (v: number, l: string) => QR }).qrcode
  if (!factory || !invite.value) return
  const q = factory(0, 'M')
  q.addData(invite.value)
  q.make()
  qr.value = q.createDataURL(6, 24)
}
useScriptTag('/werewolf-host/vendor/qrcode.js', renderQr)
watch(invite, renderQr)
const socket = io('/truth', { autoConnect: false })
let token = ''
function leave() {
  socket.disconnect()
  online.value = undefined
  pending.value = false
  connected.value = false
  token = ''
}
onBeforeUnmount(leave)
socket.on('connect', () => {
  socket.emit('enter', {
    code: online.value?.code ?? (mode.value === 2 ? code.value.trim() : ''),
    packs: selected.value,
    name: name.value,
    token,
  })
})
socket.on('ticket', (value) => {
  token = value
})
socket.on('state', (value) => {
  online.value = value
  pending.value = false
  connected.value = true
  error.value = ''
})
socket.on('notice', (message) => {
  leave()
  error.value = message
})
socket.on('connect_error', () => {
  if (!online.value) {
    leave()
    error.value = 'Không kết nối được. Thử lại hoặc chơi chung máy nhé.'
  }
})
socket.on('disconnect', () => {
  connected.value = false
})
function submit() {
  error.value = ''
  try {
    if (!mode.value) {
      addPlayer(local.value, name.value)
      name.value = ''
    } else {
      if (!name.value.trim()) throw Error('Nhập tên của bạn nhé.')
      if (mode.value === 2 && !/^\d{6}$/.test(code.value.trim()))
        throw Error('Nhập mã phòng gồm 6 chữ số.')
      pending.value = true
      socket.connect()
    }
  } catch (e) {
    error.value = (e as Error).message
  }
}
function act(action: Action) {
  if (online.value) {
    if (connected.value) socket.emit('play', action, game.value.revision)
    return
  }
  if (action === 'start') {
    if (name.value.trim()) {
      submit()
      if (error.value) return
    }
    local.value.packs = [...selected.value]
  }
  play(local.value, action)
  error.value = ''
}
function finish() {
  if (window.confirm('Kết thúc ván này và về sảnh?')) act('reset')
}
function switchMode(i: number) {
  mode.value = i
  name.value = ''
  error.value = ''
}
</script>
<template>
  <main class="party">
    <header>
      <RouterLink to="/?view=all" aria-label="Về HACHITU"
        ><img src="/favicon.svg" alt="" width="38" height="38"
      /></RouterLink>
      <h1>Thật hay Thách</h1>
      <button v-if="online" class="small" @click="leave">Rời phòng</button>
      <RouterLink v-else to="/">Trang chủ</RouterLink>
    </header>
    <section v-if="!game.round" class="lobby">
      <template v-if="!online">
        <nav aria-label="Cách chơi">
          <button
            v-for="(label, i) in modes"
            :key="label"
            :aria-pressed="mode === i"
            :disabled="pending"
            @click="switchMode(i)"
          >
            {{ label }}
          </button>
        </nav>
        <form @submit.prevent="submit">
          <label v-if="mode === 2"
            >Mã phòng<input
              v-model="code"
              maxlength="6"
              inputmode="numeric"
              placeholder="6 chữ số"
              :disabled="pending"
          /></label>
          <label
            >{{ mode ? 'Tên của bạn' : 'Người chơi · ' + local.players.length + '/20' }}
            <span class="row"
              ><input
                v-model="name"
                :disabled="pending"
                autocomplete="off"
                maxlength="24"
                :placeholder="mode ? 'Biệt danh' : 'Tên người chơi'"
              />
              <button v-if="!mode" class="primary" :disabled="!name.trim()">Thêm</button></span
            ></label
          >
          <div v-if="!mode" class="people">
            <button
              v-for="(n, i) in local.players"
              :key="n"
              type="button"
              :aria-label="'Xóa ' + n"
              @click="removePlayer(local, i)"
            >
              {{ n }} ×
            </button>
          </div>
          <div v-if="mode !== 2" class="picker">
            <div class="row">
              <h2>Bộ bài · {{ count }} lá</h2>
              <button
                type="button"
                class="small"
                :disabled="pending"
                @click="selected = selected.length === decks.length ? [] : decks.map((_, i) => i)"
              >
                {{ selected.length === decks.length ? 'Bỏ chọn' : 'Chọn tất cả' }}
              </button>
            </div>
            <div class="gridpacks">
              <label
                v-for="(d, i) in decks"
                :key="d.name"
                :class="{ selected: selected.includes(i) }"
              >
                <input v-model="selected" :value="i" type="checkbox" :disabled="pending" />
                <span aria-hidden="true">{{ d.icon }}</span
                ><b>{{ d.name }}</b
                ><small>{{ d.hint }}</small>
              </label>
            </div>
          </div>
          <p v-if="error" role="alert">{{ error }}</p>
          <button
            v-if="mode"
            class="primary full"
            :disabled="pending || (!selected.length && mode === 1)"
          >
            {{ pending ? 'Đang kết nối…' : mode === 1 ? 'Tạo phòng QR' : 'Vào phòng' }}
          </button>
          <button
            v-else
            class="primary full"
            type="button"
            :disabled="!selected.length || local.players.length + Number(!!name.trim()) < 2"
            @click="act('start')"
          >
            Bắt đầu chơi
          </button>
        </form>
        <p class="help">
          {{
            mode === 0
              ? 'Từ 2 người · Chuyền máy theo lượt'
              : mode === 1
                ? 'Mời bạn quét QR hoặc gửi mã phòng sau khi tạo.'
                : 'Nhập mã do chủ phòng chia sẻ.'
          }}
        </p>
      </template>
      <template v-else>
        <div class="invite">
          <img v-if="qr" :src="qr" alt="QR mời bạn vào phòng" />
          <div>
            Mã phòng<strong>{{ online.code }}</strong>
            <button class="small" @click="copy(invite)">
              {{ copied ? 'Đã sao chép' : 'Sao chép link' }}
            </button>
          </div>
        </div>
        <h2>Phòng chờ · {{ game.players.length }}/20</h2>
        <div class="people">
          <span v-for="(n, i) in game.players" :key="n"
            >{{ n }}{{ i === online.me ? ' (bạn)' : '' }}{{ !i ? ' ♛' : '' }}</span
          >
        </div>
        <p class="help">{{ game.packs.map((i) => decks[i]?.name).join(' · ') }}</p>
        <button
          v-if="host"
          class="primary full"
          :disabled="!connected || game.players.length < 2"
          @click="act('start')"
        >
          {{ game.players.length < 2 ? 'Đợi thêm người chơi' : 'Bắt đầu chơi' }}
        </button>
        <p v-else class="help">Đợi chủ phòng bắt đầu…</p>
      </template>
    </section>
    <section v-else class="table">
      <div class="turn" aria-live="polite">
        Lượt {{ game.round }} · {{ game.players.length }} người
        <h2>{{ current }}{{ online?.me === game.turn ? ' (bạn)' : '' }}</h2>
      </div>
      <template v-if="!game.card">
        <div class="pair">
          <button
            v-for="kind in ['truth', 'dare'] as const"
            :key="kind"
            :class="kind"
            :disabled="!canPlay"
            @click="act(kind)"
          >
            <svg
              width="60"
              height="60"
              viewBox="0 0 16 16"
              shape-rendering="crispEdges"
              aria-hidden="true"
            >
              <path
                v-if="kind === 'truth'"
                fill="#ff8fae"
                d="M2 3h4v1h1v1h2V4h1V3h4v1h1v5h-2v2h-2v2H9v1H7v-1H5v-2H3V9H1V4h1Z"
              />
              <path v-else fill="#ffda64" d="M8 1h5l-4 5h5L4 16l2-7H2Z" />
              <path fill="#fff" :d="kind === 'truth' ? 'M3 5h3v1H4v2H3Z' : 'M9 2h2L8 5H7Z'" /></svg
            >{{ kind === 'truth' ? 'Thật' : 'Thách' }}
          </button>
        </div>
        <button v-if="canPlay" class="lucky full" @click="act('random')">
          <img width="30" height="30" alt="" src="/favicon.svg" />CT bốc hộ
        </button>
      </template>
      <template v-else>
        <article :class="game.card.type" aria-live="polite">
          <b>{{ game.card.type === 'truth' ? 'Thật' : 'Thách' }}</b>
          <p>{{ game.card.text }}</p>
          <small>{{ decks[game.card.pack]?.name }}</small>
        </article>
        <button v-if="canPlay" class="primary full" @click="act('next')">Xong · Lượt tiếp</button>
      </template>
      <p v-if="!canPlay" class="help">Đang chờ {{ current }}…</p>
      <div class="row">
        <button v-if="canPlay" class="small" @click="act('next')">Bỏ qua lượt</button>
        <button v-if="host" class="small" @click="finish">Kết thúc ván</button>
      </div>
      <p class="help">Cứ bỏ qua nếu bạn không thoải mái nhé!</p>
    </section>
    <p v-if="online && !connected" role="alert">Đang kết nối lại…</p>
    <footer><PixelIcon name="cards" /> HACHITU</footer>
  </main>
</template>
<style scoped src="./party.css"></style>
