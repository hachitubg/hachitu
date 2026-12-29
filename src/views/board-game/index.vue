<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { useEventListener, useFullscreen } from '@vueuse/core'
import { Icon } from '@iconify/vue'
import { art, coin, games, skills, styles, useClub } from './club'
import {
  buildCost,
  canBuild,
  canSell,
  coast,
  colors,
  finished,
  inventory,
  maxRound,
  paired,
  player,
  ranking,
  rent,
  resale,
  titles,
  value,
  type Game,
  type Action,
} from './engine'
import PlayTable from './PlayTable.vue'
import SetupPanel from './SetupPanel.vue'
import RulesPanel from './RulesPanel.vue'
import './club.css'
const club = useClub()
const {
  profile,
  day,
  challenge,
  streak,
  earned,
  toggle,
  saved,
  match: m,
  panel,
  manual,
  fast,
  start,
  resume,
  leave,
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
const mode = ref<Game>('horse')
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
const rulesMode = computed(() => m.value?.mode ?? mode.value)
const won = computed(() => m.value?.winners.includes(0))
const modalTitle = computed(() =>
  panel.value
    ? {
        setup: 'Tùy chỉnh',
        rules: 'Cách chơi',
        stats: 'Thành tích',
        lot: 'Thông tin ô',
        manage: 'Đất của bạn',
        history: 'Nhật ký',
        pause: 'Tạm dừng',
        result: 'Kết quả',
      }[panel.value]
    : '',
)
function show(which: 'setup' | 'rules', game: Game) {
  mode.value = game
  panel.value = which
}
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
  if (panel.value === 'result') return leave()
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
  if (e.code === 'Space' && m.value) {
    if (e.target instanceof HTMLElement && e.target.matches('button:focus-visible,a:focus-visible'))
      return
    e.preventDefault()
    if (!e.repeat) primary()
    return
  }
  if (e.repeat) return
  if (e.key === 'Escape' && m.value) {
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
  <main class="bgclub" :data-skin="profile.skin" :class="{ playing: m, speed: fast }">
    <div class="club-sky" aria-hidden="true">
      <i
        v-for="n of 32"
        :key="n"
        class="club-star"
        :style="{
          left: ((n * 37.3) % 97) + 1 + '%',
          top: ((n * 61.9) % 96) + 1 + '%',
          animationDelay: -(n % 13) * 0.37 + 's',
          '--spark': ((n % 4) + 2) * 2 + 'px',
        }"
      />
    </div>
    <header class="club-nav">
      <button v-if="m" class="nav-chip" title="Tạm dừng và lưu ván" @click="panel = 'pause'">
        <Icon icon="lucide:pause" /><span>Tạm dừng</span>
      </button>
      <RouterLink v-else class="nav-chip" to="/?room=arcade" aria-label="Kho ứng dụng"
        ><Icon icon="lucide:arrow-left" /><span>Kho ứng dụng</span></RouterLink
      >
      <div v-if="m" class="game-name">
        <h1>{{ titles[m.mode] }}</h1>
        <span>Vòng {{ m.round }} / {{ maxRound(m) }}</span>
      </div>
      <div class="club-controls">
        <template v-if="m">
          <button
            class="nav-chip rate"
            :title="profile.fast ? 'Tốc độ thường' : 'Tua nhanh'"
            :aria-pressed="profile.fast"
            @click="toggle('fast')"
          >
            <Icon icon="lucide:zap" />{{ fast ? '2×' : '1×' }}
          </button>
          <button
            class="nav-chip"
            title="Cách chơi"
            aria-label="Cách chơi"
            @click="panel = 'rules'"
          >
            <Icon icon="lucide:book-open" />
          </button>
        </template>
        <button v-else class="nav-chip stats-chip" aria-label="Thành tích" @click="panel = 'stats'">
          <Icon icon="lucide:trophy" /> <span>Thành tích</span>
        </button>
        <button
          class="nav-chip"
          :aria-label="profile.sound ? 'Tắt âm thanh' : 'Bật âm thanh'"
          :title="profile.sound ? 'Tắt âm thanh' : 'Bật âm thanh'"
          @click="toggle('sound')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 9H7L12 5V19L7 15H3Z" />
            <path v-if="profile.sound" d="M16 8Q20 12 16 16M19 5Q26 12 19 19" />
            <path v-else d="M16 9 22 15M22 9 16 15" />
          </svg>
        </button>
        <button
          v-if="isSupported && !fullscreenError"
          class="nav-chip full-btn"
          :aria-label="isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'"
          title="Toàn màn hình (F)"
          @click="full"
        >
          <Icon :icon="isFullscreen ? 'lucide:shrink' : 'lucide:move-diagonal-2'" />
        </button>
      </div>
    </header>

    <section v-if="!m" class="club-lobby" aria-label="Chọn trò chơi">
      <div class="club-logo">
        <span><i /> HACHITU <i /></span>
        <h1>Board <b>Game</b></h1>
      </div>
      <div class="club-cards">
        <article v-for="game of games" :key="game" class="game-card" :class="game">
          <img :src="art[game]" alt="" fetchpriority="high" draggable="false" />
          <div class="card-tags">
            <span v-if="profile.saves[game]"
              ><Icon icon="lucide:history" /> Vòng {{ profile.saves[game]!.round }}</span
            >
            <span v-else><Icon icon="lucide:users" /> 2–4 người</span>
            <button
              class="nav-chip"
              :aria-label="'Cách chơi ' + titles[game]"
              title="Cách chơi"
              @click="show('rules', game)"
            >
              <Icon icon="lucide:book-open" />
            </button>
          </div>
          <div class="card-bottom">
            <h2>{{ titles[game] }}</h2>
            <p v-if="profile.saves[game]">
              {{ profile.saves[game]!.players.map((p) => p.name).join(' · ') }}
            </p>
            <p v-else>
              {{
                game === 'horse'
                  ? 'Xuất quân, đá ngựa, đua về chuồng'
                  : 'Mua đất, xây nhà, làm giàu ven biển'
              }}
            </p>
            <div class="card-actions">
              <button class="gloss" @click="resume(game)">
                <Icon icon="lucide:play" />{{ profile.saves[game] ? 'Chơi tiếp' : 'Chơi với máy' }}
              </button>
              <button
                class="settings-btn"
                :aria-label="'Tùy chỉnh ' + titles[game]"
                title="Tùy chỉnh ván mới"
                @click="show('setup', game)"
              >
                <Icon icon="lucide:sliders-horizontal" />
              </button>
            </div>
          </div>
        </article>
      </div>
      <button
        class="daily-club"
        :class="{ complete: profile.lastDay === day }"
        @click="profile.lastDay === day ? (panel = 'stats') : resume(challenge)"
      >
        <span class="daily-icon"
          ><Icon :icon="profile.lastDay === day ? 'lucide:check' : 'lucide:gift'"
        /></span>
        <span class="daily-label"
          ><b>{{ profile.lastDay === day ? 'Đã nhận sao hôm nay' : 'Thử thách hôm nay' }}</b
          ><small>{{
            profile.lastDay === day
              ? 'Mai quay lại để nối chuỗi nhé!'
              : 'Chơi hết 1 ván ' + titles[challenge] + ' để nhận 1 sao'
          }}</small></span
        >
        <span class="streak"><Icon icon="lucide:zap" /> {{ streak }} ngày</span>
        <Icon icon="lucide:chevron-right" />
      </button>
    </section>
    <PlayTable v-else :m="m" :club="club" @inspect="inspect" />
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
          <span>{{ modalTitle }}</span
          ><button
            class="nav-chip"
            :aria-label="panel === 'result' ? 'Về sảnh' : 'Đóng'"
            @click="dismiss"
          >
            <Icon icon="lucide:x" />
          </button>
        </div>
        <SetupPanel
          v-if="panel === 'setup'"
          :mode="mode"
          :replace="!!profile.saves[mode]"
          @start="start"
        />
        <RulesPanel v-else-if="panel === 'rules'" :mode="rulesMode" />
        <template v-else-if="panel === 'stats'">
          <h2>Thành tích của bạn</h2>
          <div class="stat-grid">
            <span
              ><b>{{ profile.wins }}/{{ profile.played }}</b
              >Ván thắng</span
            >
            <span
              ><b>★ {{ profile.stars }}</b
              >Sao đã nhận</span
            >
            <span
              ><b>{{ streak }}</b
              >Ngày liên tiếp</span
            >
          </div>
          <p>
            Hoàn thành thử thách mỗi ngày để nối chuỗi. Chiến thắng tính cho người chơi số 1. Thành
            tích và ván dở được lưu trên trình duyệt này.
          </p>
          <h3>Mẫu xúc xắc</h3>
          <div class="club-skins">
            <button
              v-for="skin of styles"
              :key="skin.key"
              :data-skin="skin.key"
              :aria-pressed="profile.skin === skin.key"
              :disabled="profile.stars < skin.stars"
              @click="club.selectSkin(skin)"
            >
              <span><Icon icon="lucide:dice-5" /></span>{{ skin.name }}
              <small v-if="profile.stars < skin.stars"
                ><Icon icon="lucide:lock-keyhole" /> {{ skin.stars }} ★</small
              >
              <small v-else>{{ profile.skin === skin.key ? 'Đang dùng' : 'Chọn' }}</small>
            </button>
          </div>
          <h3>Ván gần đây</h3>
          <p v-if="!profile.recent.length">Chơi hết ván đầu tiên để ghi lại kết quả nhé.</p>
          <div v-for="(item, i) of profile.recent" :key="i" class="history-row">
            <Icon :icon="item.won ? 'lucide:trophy' : 'lucide:flag'" /><span
              >{{ titles[item.game] }} <small>Nhất · {{ item.winner }}</small></span
            ><small>{{ item.date }}</small>
          </div>
        </template>
        <template v-else-if="m">
          <template v-if="panel === 'pause'">
            <h2>{{ titles[m.mode] }}</h2>
            <p>
              Vòng {{ m.round }}/{{ maxRound(m) }} · {{ m.players.length }} người
              {{ m.players.some((p) => p.bot) ? '· Máy ' + skills[m.skill].toLowerCase() : '' }}
            </p>
            <button class="gloss" @click="dismiss"><Icon icon="lucide:play" /> Tiếp tục</button>
            <button class="sub-act" @click="panel = 'rules'">
              <Icon icon="lucide:book-open" /> Cách chơi
            </button>
            <button class="sub-act" @click="leave">
              <Icon icon="lucide:home" /> {{ saved ? 'Lưu và về sảnh' : 'Về sảnh' }}
            </button>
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
                Cùng cặp với {{ coast.find((v) => v !== site && v.group === site.group)?.name }}. Sở
                hữu cả hai để tăng 50% tiền thuê.
              </p>
              <template v-if="manual && canSell(m, selected)">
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
            <div class="winner-medal">
              <Icon icon="lucide:trophy" /><i
                v-for="n of 25"
                :key="n"
                :style="{
                  left: ((n * 37) % 100) + '%',
                  background: colors[n % 4]!.light,
                  animationDelay: (n % 6) * 0.13 + 's',
                }"
              />
            </div>
            <h2>
              {{
                m.winners.length > 1
                  ? 'Đồng hạng nhất'
                  : won
                    ? 'Bạn thắng rồi!'
                    : m.players[m.winners[0]!]!.name + ' chiến thắng!'
              }}
            </h2>
            <p v-if="earned" class="notice">
              ★ +1 sao · Hoàn thành thử thách hôm nay!
              <span v-if="styles.some((s) => s.stars === profile.stars)"
                >Đã mở khóa xúc xắc {{ styles.find((s) => s.stars === profile.stars)?.name }} trong
                Thành tích.</span
              >
            </p>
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
            <button class="sub-act" @click="leave">Về sảnh</button>
          </template>
        </template>
      </div>
    </dialog>
  </main>
</template>
