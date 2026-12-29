<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { useEventListener, useFullscreen } from '@vueuse/core'
import { Icon } from '@iconify/vue'
import { coin, games, skills, useClub } from './club'
import {
  buildCost,
  canBuild,
  canSell,
  coast,
  colors,
  finished,
  inventory,
  maxRound,
  partner,
  paired,
  player,
  ranking,
  rent,
  resale,
  titles,
  value,
  type Action,
} from './engine'
import PlayTable from './PlayTable.vue'
import SetupPanel from './SetupPanel.vue'
import RulesPanel from './RulesPanel.vue'
import './club.css'
const club = useClub()
const {
  profile,
  toggle,
  saved,
  match: m,
  panel,
  manual,
  fast,
  start,
  switchGame,
  replay,
  act,
  primary,
} = club
const { isSupported, isFullscreen, toggle: toggleFull } = useFullscreen()
const fullscreenError = ref(false)
async function full() {
  try {
    await toggleFull()
  } catch {
    fullscreenError.value = true
  }
}
const modal = ref<HTMLDialogElement>()
const mode = computed(() => m.value.mode)
const fromManage = ref(false)
const selected = ref(0)
const lot = computed(() => m.value?.lots[selected.value])
const site = computed(() => coast[selected.value]!)
const owner = computed(() => m.value?.players[lot.value?.owner ?? -1])
const effects = {
  port: 'Qua cảng nhận 240 xu. Dừng chân ở đây nhận thêm 100 xu.',
  gift: 'Mở rương ngẫu nhiên để nhận 120, 180 hoặc 260 xu.',
  market: 'Phiên chợ có thể đem lại 100 hoặc 160 xu, cũng có thể khiến bạn mất 80 hoặc 120 xu.',
  tax: 'Trả 90 xu để tu sửa cầu.',
  park: 'Nhận 60 xu và thêm 25 xu cho mỗi mảnh đất đang sở hữu.',
  boat: 'Đi tiếp 3 ô đến Phí cầu và trả 90 xu.',
  lot: '',
}

const modalTitle = computed(() =>
  panel.value
    ? {
        setup: 'Tùy chỉnh',
        rules: 'Cách chơi',

        lot: 'Thông tin ô',
        manage: 'Đất của bạn',
        history: 'Nhật ký',
        pause: 'Tạm dừng',
        result: 'Kết quả',
      }[panel.value]
    : '',
)
function inspect(id: number) {
  if (club.busy.value) return
  fromManage.value = panel.value === 'manage'
  selected.value = id
  panel.value = 'lot'
}
function property(action: Action) {
  panel.value = ''
  act(action)
}
function dismiss() {
  if (panel.value === 'result') return
  if (panel.value === 'lot' && fromManage.value) {
    panel.value = 'manage'
    return
  }
  panel.value = ''
}
watch(panel, async (which) => {
  await nextTick()
  if (!modal.value) return
  if (which) {
    if (!modal.value.open) modal.value.showModal()
    modal.value.scrollTop = 0
    modal.value.focus({ preventScroll: true })
  } else modal.value.close()
})
useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.isComposing ||
    panel.value ||
    e.target instanceof HTMLInputElement
  )
    return
  if (e.code === 'Space') {
    if (e.target instanceof HTMLElement && e.target.matches('button:focus-visible,a:focus-visible'))
      return
    e.preventDefault()
    if (!e.repeat) primary()
    return
  }
  if (e.repeat) return
  if (e.key === 'Escape') {
    e.preventDefault()
    panel.value = 'pause'
    return
  }
  if (e.code === 'KeyF' && isSupported.value) {
    void full()
    return
  }
  if (m.value?.phase === 'move' && /^[1-4]$/.test(e.key))
    act({ type: 'move', id: Number(e.key) - 1 })
})
</script>
<template>
  <main class="bgclub" :class="{ speed: fast }">
    <header class="club-nav">
      <RouterLink class="home-return" to="/?room=arcade" aria-label="Kho ứng dụng"
        ><Icon icon="lucide:arrow-left" /><span>HACHITU</span></RouterLink
      >
      <nav aria-label="Chọn bàn chơi">
        <button
          v-for="game of games"
          :key="game"
          :aria-pressed="mode === game"
          @click="switchGame(game)"
        >
          <svg v-if="game === 'horse'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M6 20h15v2H6zM6 18c4-4 6-6 6-9l-4 4-4-1 3-7V2l4 1c8 1 8 8 10 15z M9.3 6.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2"
            />
          </svg>
          <Icon v-else icon="lucide:building-2" />{{ titles[game] }}
        </button>
      </nav>
      <div class="club-tools">
        <button
          class="new-table"
          @click="panel = 'setup'"
          aria-label="Ván mới"
          title="Ván mới và chọn người chơi"
        >
          <Icon icon="lucide:plus" /><span>Ván mới</span>
        </button>
        <button
          class="club-icon question"
          aria-label="Cách chơi"
          title="Cách chơi"
          @click="panel = 'rules'"
        >
          <Icon icon="lucide:book-open" />
        </button>
        <button
          class="club-icon"
          aria-label="Cài đặt"
          title="Cài đặt và tạm dừng (Esc)"
          @click="panel = 'pause'"
        >
          <Icon icon="lucide:settings" />
        </button>
      </div>
    </header>
    <PlayTable :key="mode" :m="m" :club="club" @inspect="inspect" />
    <p v-if="!saved" class="storage-error" role="alert">
      Trình duyệt không cho lưu. Ván này chỉ có trong phiên đang mở.
    </p>

    <dialog
      ref="modal"
      class="club-modal"
      :aria-label="modalTitle"
      @cancel.prevent="dismiss"
      @click.self="dismiss"
    >
      <div v-if="panel" class="modal-content">
        <div class="modal-nav">
          <span>{{ modalTitle }}</span>
          <button v-if="panel !== 'result'" class="club-icon" aria-label="Đóng" @click="dismiss">
            <Icon icon="lucide:x" />
          </button>
        </div>
        <SetupPanel
          v-if="panel === 'setup'"
          :mode="mode"
          :replace="m.phase !== 'done' && !!m.dice.length"
          @start="start"
        />
        <RulesPanel v-else-if="panel === 'rules'" :mode="mode" />
        <template v-else>
          <template v-if="panel === 'pause'">
            <h2>{{ titles[mode] }}</h2>
            <p>
              Vòng {{ m.round }}/{{ maxRound(m) }} · {{ m.players.length }} người
              {{ m.players.some((p) => p.bot) ? '· Máy ' + skills[m.skill].toLowerCase() : '' }}
            </p>
            <div class="option-line">
              Âm thanh<button
                class="switch"
                role="switch"
                :aria-checked="profile.sound"
                aria-label="Âm thanh"
                @click="toggle('sound')"
              >
                <i />
              </button>
            </div>
            <div class="option-line">
              Tốc độ
              <div class="choices">
                <button
                  v-for="(label, k) of ['1×', '2×']"
                  :key="label"
                  :aria-pressed="profile.fast === !!k"
                  @click="profile.fast !== !!k && toggle('fast')"
                >
                  {{ label }}
                </button>
              </div>
            </div>
            <button v-if="isSupported && !fullscreenError" class="sub-act" @click="full">
              <Icon :icon="isFullscreen ? 'lucide:shrink' : 'lucide:move-diagonal-2'" />{{
                isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'
              }}
            </button>
            <button class="sub-act" @click="panel = 'rules'">
              <Icon icon="lucide:book-open" />Cách chơi
            </button>
            <button class="sub-act" @click="panel = 'history'">
              <Icon icon="lucide:history" />Nhật ký ván này
            </button>
            <button class="gloss" @click="dismiss">Tiếp tục</button>
          </template>
          <template v-else-if="panel === 'history'">
            <h2>Diễn biến ván đấu</h2>
            <p v-for="(line, i) of m.log" :key="i" class="log-entry">{{ line }}</p>
          </template>
          <template v-else-if="panel === 'manage'">
            <h2>{{ player(m).name }} · {{ coin(player(m).money) }} xu</h2>
            <p v-if="m.debt" class="notice">
              Còn thiếu {{ coin(m.debt.amount - player(m).money) }} xu. Chọn đất để bán.
            </p>
            <p v-else>Chọn đất để xem tiền thuê, xây thêm nhà hoặc bán lại.</p>
            <button
              v-for="id of inventory(m, m.turn)"
              :key="id"
              class="sub-act property-row"
              @click="inspect(id)"
            >
              {{ coast[id]!.name }}
              <small>Cấp {{ m.lots[id]!.level }} · Bán {{ resale(m, id) }} xu</small
              ><Icon icon="lucide:chevron-right" />
            </button>
          </template>
          <template v-else-if="panel === 'lot' && lot">
            <h2>{{ site.name }}</h2>
            <template v-if="site.kind === 'lot'">
              <p v-if="owner">
                Chủ đất · {{ owner.name }} · Cấp {{ lot.level }}/3
                {{ paired(m, selected) ? '· Đủ cặp +50%' : '' }}
              </p>
              <p v-else>Đất trống · Dừng ở ô này để mua.</p>
              <div class="stat-grid">
                <span
                  ><b>{{ site.price }}</b
                  >Giá gốc</span
                ><span
                  ><b>{{ rent(m, selected) }}</b
                  >Tiền thuê</span
                ><span
                  ><b>{{ buildCost(selected) }}</b
                  >Phí xây</span
                >
              </div>
              <p>
                Cùng cặp với {{ coast[partner(selected)]?.name }}. Sở hữu cả hai để tăng 50% tiền
                thuê.
              </p>
              <template v-if="manual && canSell(m, selected)">
                <p v-if="canBuild(m, selected)">
                  Nâng cấp để tăng tiền thuê từ {{ rent(m, selected) }} lên
                  <b>{{ rent(m, selected, lot.level + 1) }} xu</b>.
                </p>
                <button
                  v-if="!m.debt"
                  class="gloss"
                  :disabled="!canBuild(m, selected)"
                  @click="property({ type: 'build', id: selected })"
                >
                  {{
                    lot.level === 3
                      ? 'Đã đạt cấp tối đa'
                      : m.built
                        ? 'Đã xây lượt này'
                        : canBuild(m, selected)
                          ? 'Nâng cấp · ' + buildCost(selected) + ' xu'
                          : 'Chưa đủ tiền xây'
                  }}
                </button>
                <button class="sub-act" @click="property({ type: 'sell', id: selected })">
                  Bán đất · {{ resale(m, selected) }} xu
                </button>
              </template>
            </template>
            <p v-else>{{ effects[site.kind] }}</p>
          </template>
          <template v-else-if="panel === 'result'">
            <Icon class="winner-medal" icon="lucide:trophy" />
            <h2>
              {{
                m.winners.length > 1
                  ? 'Đồng hạng nhất'
                  : m.players[m.winners[0]!]!.name + ' chiến thắng!'
              }}
            </h2>
            <div v-for="(id, i) of ranking(m)" :key="id" class="history-row">
              <b :style="{ color: colors[m.players[id]!.color]!.light }"
                >#{{ m.winners.includes(id) ? 1 : i + 1 }}</b
              >
              <span>{{ m.players[id]!.name }}</span>
              <strong v-if="m.mode === 'city'">{{
                m.players[id]!.out ? 'Phá sản' : coin(value(m, id)) + ' xu'
              }}</strong>
              <strong v-else
                >{{ finished(m, m.players[id]!) }}/{{ m.players[id]!.horses.length }} ·
                {{ m.players[id]!.horses.reduce((s, v) => s + v + 1, 0) }} bước</strong
              >
            </div>
            <button class="gloss" @click="replay"><Icon icon="lucide:rotate-ccw" />Chơi lại</button>
            <button class="sub-act" @click="switchGame(mode === 'horse' ? 'city' : 'horse')">
              Chuyển sang {{ mode === 'horse' ? titles.city : titles.horse }}
            </button>
            <RouterLink class="sub-act" to="/?room=arcade">Kho ứng dụng</RouterLink>
          </template>
        </template>
      </div>
    </dialog>
  </main>
</template>
