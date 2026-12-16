<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePagesStore } from '@/stores/usePagesStore'
import { useFavoritesStore } from '@/stores/useFavoritesStore'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'
import { categories } from '@/data/categories'
import { useFilteredList } from '@/composables/useFilteredList'
import PixelIcon from './PixelIcon.vue'
import { apps } from './world'
const pages = usePagesStore(),
  favorites = useFavoritesStore(),
  recent = useRecentlyViewedStore(),
  router = useRouter()
const order = new Map(Object.keys(apps).map((path, index) => [path, index]))
function rank(path: string) {
  return order.get(path) ?? order.size
}
const { searchQuery, activeCategory, filteredList, categoryCounts } = useFilteredList({
  items: () => pages.pages.map((page) => ({ ...page, label: apps[page.path]?.[0] ?? page.name })),
  searchFields: ['label', 'name', 'description', 'path'],
  categoryField: 'category',
  debounce: 0,
})
const shown = computed(() => filteredList.value.slice().sort((a, b) => rank(a.path) - rank(b.path)))

const hints: Record<string, string> = {
  '/werewolf-host': 'Tạo làng hoặc vào phòng',
  '/hachi-studio': 'Chụp, ghép và chỉnh ảnh',
  '/chat-online': 'Trò chuyện theo phòng',
  '/score-board': 'Ghi điểm từng ván',
  '/tournament': 'Chia bảng và xếp hạng',
  '/trip-planner': 'Sắp lịch cho cả nhóm',
  '/bill-splitter': 'Chia chi phí và tính quỹ',
}
function random() {
  const page = shown.value[Math.floor(Math.random() * shown.value.length)]
  if (page) router.push(page.path)
}
</script>
<template>
  <section class="arcade">
    <h2><PixelIcon name="pad" />Trò chơi &amp; ứng dụng</h2>
    <div class="filters">
      <input
        type="search"
        v-model="searchQuery"
        aria-label="Tìm ứng dụng"
        placeholder="Tìm nhanh…"
      />
      <select v-model="activeCategory" aria-label="Danh mục">
        <option :value="null">Tất cả</option>
        <option
          v-for="c in categories.filter((c) => categoryCounts[c.id])"
          :key="c.id"
          :value="c.id"
        >
          {{ c.label }}
        </option>
      </select>
    </div>
    <div class="games">
      <article v-for="page in shown" :key="page.path">
        <RouterLink :to="page.path" :title="page.description" :aria-label="page.label">
          <img
            v-if="apps[page.path]"
            :src="'/icons' + page.path + '/180.png'"
            width="40"
            height="40"
            alt=""
          />
          <PixelIcon v-else name="pad" />
          <span
            >{{ page.label }}<small>{{ hints[page.path] }}</small></span
          >
        </RouterLink>
        <button
          :aria-pressed="favorites.isFavorite(page.path)"
          :aria-label="'Yêu thích ' + page.label"
          @click="favorites.toggleFavorite(page.path)"
        >
          {{ favorites.isFavorite(page.path) ? '★' : '☆' }}
        </button>
      </article>
      <p v-if="!shown.length">Không tìm thấy ứng dụng.</p>
    </div>
    <div class="tools">
      <button :disabled="!shown.length" @click="random"><PixelIcon name="dice" />Ngẫu nhiên</button>
      <RouterLink to="/bookmarks"><span>★</span> Yêu thích</RouterLink>
    </div>
    <div v-if="recent.recentPages.length" class="recent">
      Gần đây
      <RouterLink v-for="page in recent.recentPages.slice(0, 3)" :key="page.path" :to="page.path">{{
        apps[page.path]?.[0] ?? page.name
      }}</RouterLink
      ><button @click="recent.clearHistory()">Xóa lịch sử</button>
    </div>
  </section>
</template>
<style scoped>
.filters,
.tools,
.recent,
.games article,
.games a,
.tools > * {
  display: flex;
  align-items: center;
  gap: 10px;
}
.filters {
  margin: 18px 0 14px;
}
input {
  flex: 1;
}
select {
  max-width: 42%;
}
.games {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.games article {
  border: 1px solid var(--color-border-default);
  border-radius: 12px;
  padding-right: 6px;
  gap: 0;
}
article:hover,
article:focus-within {
  background: var(--color-bg-deep);
  border-color: var(--color-border-hover);
}
.games a {
  flex: 1;
  min-width: 0;
  min-height: 65px;
  padding: 10px 4px 10px 14px;
  font-weight: 600;
  --size: 32px;
}
article button {
  flex: none;
  width: 40px;
  height: 44px;
  font: 24px system-ui;
  color: var(--color-text-dim);
}
article button[aria-pressed='true'] {
  color: var(--color-accent-amber);
}
.tools {
  margin-top: 16px;
}
.tools > * {
  flex: 1;
  justify-content: center;
  background: var(--color-bg-elevated);
  font-weight: 600;
  min-height: 45px;
  border-radius: var(--control-radius);
  color: var(--color-accent-coral);
  --size: 21px;
}
.tools button {
  color: white;
  background: var(--color-accent-coral);
}
.tools button:disabled {
  opacity: 0.5;
}
.tools > *:hover {
  filter: brightness(0.95);
}
.tools span {
  color: var(--color-accent-amber);
  font-size: 18px;
}
.recent {
  flex-wrap: wrap;
  border-top: 1px solid var(--color-border-default);
  margin-top: 16px;
  padding-top: 12px;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.recent a {
  font-weight: 600;
  color: var(--color-accent-coral);
}
.recent button {
  margin-left: auto;
  text-decoration: underline;
}
.games p {
  grid-column: 1/-1;
  text-align: center;
  padding: 20px;
}
@media (max-width: 540px) {
  .games {
    grid-template-columns: 1fr;
    gap: 6px;
  }
  .games a {
    min-height: 51px;
    --size: 27px;
  }
  .tools > * {
    gap: 6px;
    font-size: 14px;
  }
  .filters {
    margin: 12px 0;
  }
  .filters input {
    padding-inline: 8px;
  }
}
.games img {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  flex: none;
}
.games small {
  display: block;
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-dim);
  line-height: 1.4;
}
.games article {
  background: white;
  box-shadow: 0 2px 0 #2413360b;
}
.games article:hover {
  border-color: var(--color-accent-coral);
}
.games a {
  padding: 10px;
  gap: 12px;
}
.games button {
  width: 44px;
}
@media (max-width: 360px) {
  .games a {
    gap: 8px;
    padding: 8px;
  }
  .games small {
    font-size: 12px;
  }
  .games article {
    padding-right: 0;
  }
}
</style>
