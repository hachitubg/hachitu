<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePagesStore } from '@/stores/usePagesStore'
import { useFavoritesStore } from '@/stores/useFavoritesStore'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'
import { categories } from '@/data/categories'
import PixelIcon from './PixelIcon.vue'
import { apps } from './world'

const pages = usePagesStore(),
  favorites = useFavoritesStore(),
  recent = useRecentlyViewedStore()
const route = useRoute(),
  router = useRouter()
const query = ref(''),
  category = ref(''),
  notice = ref('')
const fileInput = ref<HTMLInputElement>()
const results = ref<HTMLElement>()
const tabs = { all: 'Tất cả', favorites: 'Yêu thích', recent: 'Gần đây' }
const tab = computed(() =>
  route.query.view === 'favorites' || route.query.view === 'recent' ? route.query.view : 'all',
)
const hints: Record<string, string> = {
  '/random': 'Tung xu, đua thú, thả bi, bốc bài',
  '/werewolf-host': 'Chia vai và dẫn ván chơi',
  '/truth-or-dare': 'Rút thẻ vui cùng hội bạn',
  '/hachi-studio': 'Chụp, ghép và chỉnh màu',
  '/score-board': 'Ghi điểm từng ván',
  '/tournament': 'Chia bảng và xếp hạng',
  '/trip-planner': 'Sắp lịch cho cả nhóm',
  '/bill-splitter': 'Chia chi phí và tính quỹ',
}
const aliases: Record<string, string> = {
  '/random': 'ngẫu nhiên quay số vòng quay danh sách xúc xắc lật ô chia bài',
  '/truth-or-dare': 'truth or dare thật hay thử thách',
  '/score-board': 'bảng điểm tiến lên',
  '/bill-splitter': 'chia tiền',
  '/hachi-studio': 'hachi studio camera',
  '/trip-planner': 'du lịch',
}
function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim()
}
const linkedApps = [
  {
    path: '/an-mam-xanh',
    url: 'https://an-mam-xanh.t-h-ch-1372.chatgpt.site/',
    icon: '/icons/an-mam-xanh.svg',
    name: 'An · Mầm Xanh',
    description: 'Học thiền và thực hành mỗi ngày',
    category: 'health',
  },
  {
    path: '/hachi-note',
    url: 'https://hachitubg.github.io/hachi-note/',
    icon: '/icons/hachi-note.png',
    name: 'Hachi Note',
    description: 'Học tiếng Hàn và luyện viết',
    category: 'learn',
  },
]
const order = Object.keys(apps)
const all = computed(() =>
  [
    ...linkedApps,
    ...pages.pages
      .map((page) => ({
        ...page,
        url: '',
        icon: apps[page.path] ? '/icons' + page.path + '/180.png' : '',
        rank: order.includes(page.path) ? order.indexOf(page.path) : order.length,
      }))
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'vi')),
  ].map((page) => ({
    ...page,
    label: apps[page.path]?.[0] ?? page.name,
    hint: hints[page.path] ?? page.description,
    keywords: normalize(
      [page.name, page.path, hints[page.path] ?? page.description, aliases[page.path]].join(' '),
    ),
  })),
)
const lookup = computed(() => new Map(all.value.map((page) => [page.path, page])))
function byPath(paths: string[]) {
  return paths.flatMap((path) => lookup.value.get(path) ?? [])
}
const source = computed(() =>
  tab.value === 'favorites'
    ? byPath(favorites.favoritePaths)
    : tab.value === 'recent'
      ? byPath(recent.recentEntries.map((page) => page.path))
      : all.value,
)
const groups = computed(() =>
  categories.filter((c) => all.value.some((page) => page.category === c.id)),
)
const shown = computed(() => {
  const terms = normalize(query.value).split(/\s+/)
  return source.value.filter(
    (page) =>
      (!category.value || page.category === category.value) &&
      terms.every((term) => page.keywords.includes(term)),
  )
})
watch([tab, category, query], () => {
  results.value?.scrollTo?.(0, 0)
  notice.value = ''
})
function resetFilters() {
  query.value = ''
  category.value = ''
}
function select(view: keyof typeof tabs) {
  resetFilters()
  void router.replace({ query: { ...route.query, view: view === 'all' ? undefined : view } })
}
function random() {
  const page = shown.value[Math.floor(Math.random() * shown.value.length)]
  if (!page) return
  if (page.url) {
    recent.addVisit(page.path)
    window.location.assign(page.url)
  } else void router.push(page.path)
}
async function restore(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const result = await favorites.importFavorites(file)
  notice.value = 'error' in result ? result.error : 'Đã nhập ' + result.added + ' mục.'
  input.value = ''
}
function move(path: string, step: number) {
  const paths = favorites.favoritePaths
  const index = paths.indexOf(path)
  const target = shown.value[shown.value.findIndex((page) => page.path === path) + step]
  if (index < 0 || !target) return
  const other = paths.indexOf(target.path)
  paths[index] = target.path
  paths[other] = path
}
</script>
<template>
  <section class="arcade">
    <header>
      <h2><PixelIcon name="pad" />Kho ứng dụng</h2>
      <div class="filters">
        <input
          type="search"
          v-model="query"
          placeholder="Tìm ứng dụng…"
          aria-label="Tìm ứng dụng"
          @keydown.enter.prevent="shown.length === 1 && random()"
        />
        <select v-model="category" aria-label="Danh mục">
          <option value="">Danh mục</option>
          <option v-for="c in groups" :key="c.id" :value="c.id">{{ c.label }}</option>
        </select>
      </div>
      <nav aria-label="Bộ sưu tập">
        <button v-for="(name, id) in tabs" :key="id" :aria-pressed="tab === id" @click="select(id)">
          {{ name }}
        </button>
      </nav>
    </header>
    <div ref="results" class="results">
      <div class="games">
        <article v-for="(page, index) in shown" :key="page.path">
          <component
            :is="page.url ? 'a' : 'RouterLink'"
            v-bind="page.url ? { href: page.url } : { to: page.path }"
            :aria-label="page.label"
            :title="page.description"
            @click="page.url && recent.addVisit(page.path)"
          >
            <img v-if="page.icon" :src="page.icon" width="44" height="44" alt="" loading="lazy" />
            <PixelIcon v-else name="pad" />
            <span
              >{{ page.label }}<small>{{ page.hint }}</small></span
            >
          </component>
          <button
            class="star"
            :aria-pressed="favorites.isFavorite(page.path)"
            :aria-label="'Yêu thích ' + page.label"
            @click="favorites.toggleFavorite(page.path)"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2 15 8.3 22 9.4 17 14.3 18.2 21 12 17.7 5.8 21 7 14.3 2 9.4 9 8.3Z" />
            </svg>
          </button>
          <div v-if="tab === 'favorites' && shown.length > 1" class="order">
            <button
              :disabled="!index"
              :aria-label="'Đưa lên ' + page.label"
              @click="move(page.path, -1)"
            >
              ↑
            </button>
            <button
              :disabled="index === shown.length - 1"
              :aria-label="'Đưa xuống ' + page.label"
              @click="move(page.path, 1)"
            >
              ↓
            </button>
          </div>
        </article>
      </div>
      <div v-if="!shown.length" class="empty">
        <PixelIcon name="bag" />
        <p v-if="query || category">Không tìm thấy ứng dụng phù hợp.</p>
        <p v-else-if="tab === 'favorites'">Chạm vào ngôi sao cạnh ứng dụng để lưu vào đây.</p>
        <p v-else>Bạn chưa mở ứng dụng nào.</p>
        <button v-if="query || category" @click="resetFilters">Xóa bộ lọc</button>
        <button v-else @click="select('all')">Xem tất cả ứng dụng</button>
      </div>
    </div>
    <footer>
      <small role="status">{{ shown.length }} ứng dụng</small>
      <button v-if="tab === 'all'" :disabled="!shown.length" @click="random">
        <PixelIcon name="dice" />Ngẫu nhiên
      </button>
      <button v-if="tab === 'recent' && source.length" @click="recent.clearHistory()">
        Xóa lịch sử
      </button>
      <template v-if="tab === 'favorites'">
        <button :disabled="!source.length" @click="favorites.exportFavorites()">Xuất</button>
        <button @click="fileInput?.click()">Nhập</button>
        <input ref="fileInput" hidden type="file" accept=".json" @change="restore" />
      </template>
    </footer>
    <p v-if="notice" role="status">{{ notice }}</p>
  </section>
</template>
<style scoped>
.arcade {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
header {
  display: grid;
  gap: 12px;
}
.filters,
nav,
footer,
footer button,
.games a,
article,
.order {
  display: flex;
  align-items: center;
  gap: 10px;
}
.filters input {
  flex: 1;
  width: 0;
}
.filters select {
  max-width: 41%;
  color: var(--color-accent-coral);
}
nav {
  gap: 4px;
  padding: 4px;
  border-radius: 13px;
  background: #e9e2f6;
}
button {
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-accent-coral);
}
button:disabled {
  opacity: 0.38;
}
nav button {
  flex: 1;
  color: var(--color-text-secondary);
  white-space: nowrap;
}
nav button[aria-pressed='true'] {
  background: var(--color-accent-coral);
  color: white;
  box-shadow: 0 2px 4px #31165235;
}
.results {
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 4px;
  min-height: min(244px, 30dvh);
  margin: -4px;
}
.games {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
article {
  border: 1px solid var(--color-border-default);
  background: white;
  border-radius: 14px;
  box-shadow: 0 2px 0 #3620550b;
  gap: 0;
  flex-wrap: wrap;
  padding-right: 5px;
}
article:hover,
article:focus-within {
  border-color: var(--color-border-hover);
}
.games a {
  flex: 1;
  padding: 13px 4px 13px 12px;
  min-width: 0;
  font-weight: 600;
  line-height: 1.4;
  border-radius: 12px;
  overflow-wrap: anywhere;
}
img {
  flex: none;
  border-radius: 12px;
}
small {
  display: block;
  font-weight: 400;
  color: var(--color-text-dim);
  font-size: 13px;
}
.games small {
  margin-top: 3px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.star,
.order button {
  width: 44px;
  display: grid;
  place-items: center;
}
.star {
  color: #837594;
  fill: none;
}
.star[aria-pressed='true'] {
  color: #a95a09;
  fill: #ffc04c;
}
.star:hover,
.order button:not(:disabled):hover {
  background: #f4effc;
}
.order {
  flex-basis: 100%;
  justify-content: flex-end;
  border-top: 1px solid var(--color-bg-elevated);
}
.order button {
  font-size: 20px;
}
footer {
  border-top: 1px solid var(--color-border-default);
  padding-top: 10px;
}
footer small {
  margin-right: auto;
}
footer button,
.empty button {
  --size: 21px;
  background: var(--color-bg-elevated);
  padding: 0 12px;
}
.empty {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
  padding: 18px;
  color: var(--color-text-secondary);
}
@media (max-width: 620px) {
  .games {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  .games a {
    padding-block: 10px;
  }
}
@media (max-width: 370px) {
  nav button {
    font-size: 13px;
  }
  .filters {
    gap: 5px;
  }
  .filters input,
  .filters select {
    padding-inline: 6px;
  }
  img {
    width: 36px;
  }
  .games a {
    font-size: 14px;
    padding-left: 8px;
    gap: 8px;
  }
}
@media (max-height: 520px) {
  header {
    gap: 5px;
    grid-template-columns: 1fr 1fr;
  }
  header h2 {
    grid-column: 1/-1;
  }
  .arcade {
    gap: 6px;
  }
  footer {
    padding-top: 0;
    border: 0;
  }
  nav button {
    font-size: 12px;
  }
  .filters select {
    max-width: 43%;
  }
}
</style>
