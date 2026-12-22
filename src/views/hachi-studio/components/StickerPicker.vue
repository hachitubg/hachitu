<script setup lang="ts">
import { ref, onScopeDispose } from 'vue'
import { Icon } from '@iconify/vue'
import { clock, type LayerKind } from '../utils/decorations'
import { searchCity, weatherAt, skies, type City } from '../utils/weather'
const emit = defineEmits<{ add: [kind: LayerKind, text: string, icon?: string] }>()
const tab = ref<'place' | 'weather' | null>(null)
const place = ref('')
const cities = ref<City[]>([])
const pending = ref(false)
const warning = ref('')
const degrees = ref<number>()
const icon = ref('☀️')
const source = ref('')
const now = ref(clock())
const timer = setInterval(() => (now.value = clock()), 15000)
const emoji = [
  '✨',
  '❤️',
  '🌷',
  '🔥',
  '🫶',
  '🥹',
  '📸',
  '💫',
  '🥰',
  '🍀',
  '🦋',
  '☕',
  '🌻',
  '🐶',
  '🌊',
  '💗',
  '🎧',
  '🌈',
  '💋',
  '✈️',
  '🎂',
  '🥂',
  '🍓',
  '🎈',
]
let request: AbortController | undefined
function cancel() {
  request?.abort()
  pending.value = false
  warning.value = ''
  cities.value = []
  source.value = ''
}
function open(next: typeof tab.value) {
  cancel()
  tab.value = next
}
onScopeDispose(() => {
  cancel()
  clearInterval(timer)
})
async function run(task: (s: AbortSignal) => Promise<void>) {
  cancel()
  pending.value = true
  const ctrl = new AbortController()
  request = ctrl
  const timeout = setTimeout(() => {
    if (!ctrl.signal.aborted) {
      ctrl.abort()
      pending.value = false
      warning.value = 'Kết nối chậm. Bạn có thể nhập tay.'
    }
  }, 14000)
  try {
    await task(ctrl.signal)
  } catch {
    if (!ctrl.signal.aborted) warning.value = 'Chưa lấy được dữ liệu. Hãy thử lại hoặc nhập tay.'
  } finally {
    clearTimeout(timeout)
    if (!ctrl.signal.aborted) pending.value = false
  }
}
function setSky(sky: string) {
  icon.value = sky
  source.value = ''
}
function search() {
  if (place.value.trim().length < 2) return
  void run(async (signal) => {
    const results = await searchCity(place.value, signal)
    if (signal.aborted) return
    cities.value = results
    if (!results.length) warning.value = 'Không tìm thấy. Thử tên tỉnh hoặc thành phố.'
  })
}
function select(city?: City) {
  if (city && tab.value === 'place') {
    emit('add', 'place', city.name)
    return
  }
  void run(async (signal) => {
    const coords =
      city ??
      (await new Promise<GeolocationCoordinates>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), reject, {
          timeout: 8000,
          maximumAge: 600000,
        }),
      ))
    if (signal.aborted) return
    const result = await weatherAt(coords, signal)
    if (signal.aborted) return
    icon.value = result.icon
    degrees.value = result.temperature
    source.value = city?.name ?? 'Vị trí hiện tại'
  })
}
</script>

<template>
  <div class="stickers">
    <template v-if="!tab">
      <div class="cards">
        <button aria-label="Thêm giờ" @click="emit('add', 'time', clock())">
          <b>{{ now }}</b
          ><span>Giờ</span>
        </button>
        <button aria-label="Thêm địa điểm" @click="open('place')">
          <b><Icon icon="lucide:map-pin" width="18" />Check-in</b><span>Địa điểm</span>
        </button>
        <button aria-label="Thêm thời tiết" @click="open('weather')">
          <b>🌤️ °C</b><span>Thời tiết</span>
        </button>
      </div>
      <div class="emoji">
        <button v-for="item in emoji" :key="item" @click="emit('add', 'emoji', item)">
          {{ item }}
        </button>
      </div>
    </template>
    <template v-else>
      <div class="line">
        <button class="back" aria-label="Về sticker" @click="open(null)">
          <Icon icon="lucide:arrow-left" width="18" />
        </button>
        <input
          v-model="place"
          maxlength="50"
          :placeholder="tab === 'weather' ? 'Tìm thành phố…' : 'Tên địa điểm…'"
          aria-label="Tên địa điểm"
          @input="cancel"
          @keydown.enter.prevent="search"
        />
        <button
          class="back"
          :disabled="pending || place.trim().length < 2"
          aria-label="Tìm địa điểm"
          @click="search"
        >
          <Icon icon="lucide:search" width="18" />
        </button>
      </div>
      <div v-if="pending || warning" role="status">{{ pending ? 'Đang tìm…' : warning }}</div>
      <button
        v-for="city in cities"
        :key="city.latitude + '-' + city.longitude"
        class="result"
        @click="select(city)"
      >
        <Icon icon="lucide:map-pin" width="16" />{{
          [city.name, city.admin1, city.country].filter(Boolean).join(', ')
        }}
      </button>
      <button
        v-if="tab === 'place'"
        class="insert"
        :disabled="!place.trim()"
        @click="emit('add', 'place', place.trim())"
      >
        Chèn tên đã nhập
      </button>
      <template v-else>
        <button class="locate" :disabled="pending" @click="select()">
          <Icon icon="lucide:locate-fixed" width="16" />Thời tiết tại vị trí của tôi
        </button>
        <div class="skies">
          <button v-for="sky in skies" :key="sky" :aria-pressed="icon === sky" @click="setSky(sky)">
            {{ sky }}
          </button>
        </div>
        <div class="line">
          <input
            aria-label="Nhiệt độ"
            type="number"
            min="-100"
            max="65"
            placeholder="Nhập °C"
            v-model.number="degrees"
            @input="source = ''"
          />
          <button
            class="insert"
            :disabled="pending || typeof degrees !== 'number' || degrees < -100 || degrees > 65"
            @click="emit('add', 'weather', degrees + '°C', icon)"
          >
            Chèn {{ icon }} {{ degrees }}°C
          </button>
        </div>
      </template>
      <small
        >{{ source ? source + ' · ' : ''
        }}<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
        nhận tên khi tìm kiếm{{
          tab === 'weather' ? ' hoặc tọa độ làm tròn khi tra thời tiết' : ''
        }}. Nhập tay để dùng ngoại tuyến.</small
      >
    </template>
  </div>
</template>
<style scoped>
.stickers {
  font-size: 13px;
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
  padding: 4px 0;
}
.cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.cards button {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 5px;
  background: linear-gradient(135deg, #493771, #9074cf);
  border-radius: 15px;
  padding: 8px 0;
  color: white;
  min-height: 86px;
}
.cards button:nth-child(2) {
  background: linear-gradient(135deg, #fff0ea, #ffd7d8);
  color: #763840;
}
.cards button:last-child {
  background: linear-gradient(135deg, #dcecff, #bde8f3);
  color: #184e71;
}
.cards b {
  display: flex;
  align-items: center;
  gap: 3px;
  font:
    700 28px/1.15 'Studio Condensed',
    sans-serif;
}
.cards button:nth-child(2) b {
  font:
    700 12px/1.2 'Be Vietnam Pro',
    sans-serif;
  background: white;
  color: #241940;
  border-radius: 20px;
  padding: 6px;
  transform: rotate(-5deg);
}
.cards b svg {
  color: #da417a;
}
.cards span {
  font-weight: 600;
  font-size: 12px;
}
.emoji,
.skies {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 3px;
}
.emoji button,
.skies button {
  font-size: 27px;
  min-height: 45px;
  border-radius: 10px;
}
.skies {
  grid-template-columns: repeat(8, 1fr);
}
.skies button {
  font-size: 20px;
  min-height: 36px;
}
.emoji button:hover,
.skies [aria-pressed='true'],
.back,
.result:hover {
  background: #f0ebff;
}
.line,
.result,
.locate {
  display: flex;
  gap: 7px;
  align-items: center;
}
input {
  min-width: 0;
  width: 0;
  flex: 1;
  border: 1px solid #ddd8ec;
  border-radius: 12px;
  padding: 9px;
  font-size: 16px;
}
.back {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
}
.result,
.locate {
  min-height: 34px;
  color: #6137ab;
  text-align: left;
  font-weight: 600;
}
.insert {
  font-weight: 600;
  border-radius: 12px;
  background: #6740bf;
  color: white;
  min-height: 42px;
  padding: 0 16px;
}
button:disabled {
  opacity: 0.45;
}
small {
  color: #696476;
  line-height: 1.55;
  font-size: 11px;
}
a {
  text-decoration: underline;
}
@media (max-width: 360px) {
  .cards {
    gap: 4px;
  }
  .cards button:nth-child(2) b {
    font-size: 10px;
  }
  .skies button {
    font-size: 18px;
  }
}
</style>
