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
        placeholder="Tìm game, ứng dụng…"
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
          <PixelIcon :name="apps[page.path]?.[1] ?? 'pad'" />
          <span>{{ page.label }}</span>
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
.arcade {
  padding: 0 clamp(12px, 3vw, 26px) 20px;
  --accent: #7ff5dc;
}
h2 {
  margin: 0 clamp(-26px, -3vw, -12px);
  background: #322054;
  border-bottom: 3px solid #9566cd;
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 11px 46px 11px 16px;
  text-shadow: 2px 3px #140b2c;
  --size: 34px;
}
.filters,
.tools,
.recent {
  display: flex;
  gap: 10px;
  align-items: center;
}
.filters {
  margin: 18px 0;
}
input,
select {
  font: inherit;
  min-width: 0;
  height: 42px;
  color: #fff8dc;
  background: #120f2b;
  border: 2px solid #71569b;
  padding: 4px 10px;
}
input {
  flex: 1;
}
input::placeholder {
  color: #bcb2db;
}
select {
  max-width: 39%;
}
.games {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
article {
  position: relative;
  display: flex;
  align-items: center;
  background: #312655;
  border: 2px solid #6e569d;
  box-shadow:
    inset 0 3px #463769,
    0 4px #0e0a24;
}
article a {
  display: flex;
  gap: 14px;
  align-items: center;
  flex: 1;
  min-width: 0;
  padding: 12px 0 12px 14px;
  text-shadow: 2px 2px #16112e;
  line-height: 1;
  overflow-wrap: anywhere;
}
article button {
  flex: none;
  width: 44px;
  align-self: stretch;
  font: 25px monospace;
  color: #ab94d7;
}
article button[aria-pressed='true'],
article button:hover,
.tools span {
  color: #ffcf66;
}
article:is(:hover, :focus-within) {
  color: var(--accent);
  background: #1f394d;
  border-color: var(--accent);
  box-shadow: 0 4px #115264;
}
article:is(:hover, :focus-within) .glyph {
  translate: 0 -2px;
}
.tools {
  margin-top: 20px;
  justify-content: center;
  --size: 23px;
}
.tools > * {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  background: #46316a;
  color: #fff2ce;
  box-shadow: 0 4px #251333;
  padding: 9px 16px;
  line-height: 1;
}
.tools button {
  background: var(--accent);
  color: #121632;
  box-shadow: 0 4px #318d93;
}
.tools button:disabled {
  opacity: 0.45;
}
.tools > *:hover {
  filter: brightness(1.15);
}
.recent {
  border-top: 2px dashed #695382;
  padding-top: 12px;
  margin-top: 21px;
  color: #ccb0fd;
  flex-wrap: wrap;
  font-size: 20px;
}
.recent a {
  color: var(--accent);
}
.recent button {
  margin-left: auto;
  text-decoration: underline;
}
.games p {
  grid-column: 1/-1;
  text-align: center;
  padding: 14px;
}
@media (max-width: 595px) {
  .arcade {
    padding-bottom: 16px;
  }
  .games {
    grid-template-columns: 1fr;
    gap: 7px;
  }
  article a {
    --size: 29px;
    padding: 7px 0 7px 12px;
  }
  .filters {
    gap: 6px;
    margin: 12px 0;
  }
  input,
  select {
    font-size: 19px;
    padding: 4px 6px;
  }
  .tools {
    margin-top: 15px;
    gap: 8px;
  }
  .tools > * {
    font-size: 20px;
    gap: 5px;
    padding: 9px 6px;
    flex: 1;
  }
  h2 {
    gap: 7px;
    --size: 28px;
    padding-left: 10px;
  }
}
@media (max-height: 620px) and (max-width: 595px) {
  .filters {
    margin: 8px 0;
  }
  .games {
    gap: 5px;
  }
  article a {
    --size: 24px;
    padding: 6px 0 6px 10px;
  }
  .tools {
    margin-top: 12px;
  }
}
</style>
