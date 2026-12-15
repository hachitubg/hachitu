<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePagesStore } from '@/stores/usePagesStore'
import { useFavoritesStore } from '@/stores/useFavoritesStore'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'
import { categories } from '@/data/categories'
import { useFilteredList } from '@/composables/useFilteredList'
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
  items: () => pages.pages,
  searchFields: ['name', 'description', 'path'],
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
    <h2>Trò chơi & ứng dụng</h2>
    <div class="filters">
      <input
        type="search"
        v-model="searchQuery"
        aria-label="Tìm ứng dụng"
        placeholder="Tìm ứng dụng…"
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
        <RouterLink :to="page.path" :title="page.description" :aria-label="page.name">
          <img :src="'/world/' + (apps[page.path]?.[1] ?? 'avatar') + '.webp'" alt="" />
          {{ apps[page.path]?.[0] ?? page.name }}
        </RouterLink>
        <button
          :aria-pressed="favorites.isFavorite(page.path)"
          :aria-label="'Yêu thích ' + page.name"
          @click="favorites.toggleFavorite(page.path)"
        >
          {{ favorites.isFavorite(page.path) ? '★' : '☆' }}
        </button>
      </article>
      <p v-if="!shown.length">Không tìm thấy ứng dụng.</p>
    </div>
    <div class="tools">
      <button class="mint" :disabled="!shown.length" @click="random">⚄ Ngẫu nhiên</button
      ><RouterLink to="/bookmarks">★ Yêu thích</RouterLink>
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
  padding: clamp(15px, 3vw, 36px);
  text-align: center;
}
h2 {
  font-size: clamp(19px, 3vw, 32px);
  padding: 0 25px;
}
.filters,
.games,
.tools,
.recent {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 18px;
}
.filters {
  flex-wrap: nowrap;
}
select,
input {
  min-width: 0;
  color: ivory;
  background: #100b26;
  border: 1px solid #8875b1;
  padding: 7px 12px;
  border-radius: 8px;
}
input {
  width: 50%;
}
select {
  max-width: 44%;
}
article {
  position: relative;
  width: calc(25% - 10px);
  border: 2px solid #7953ae;
  background: #1e1332;
  border-radius: 14px;
  box-shadow: 0 4px #10061d;
}
article:hover,
article:focus-within {
  border-color: #ffd769;
  box-shadow: 0 0 16px #ffac365e;
}
article a {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 19px 2px 10px;
  font-weight: bold;
  font-size: clamp(14px, 1.4vw, 19px);
}
img {
  width: 80%;
  max-height: 14dvh;
  object-fit: contain;
  image-rendering: pixelated;
}
article button {
  position: absolute;
  right: -3px;
  top: -5px;
  color: #ffe593;
  font-size: 23px;
  text-shadow: 1px 1px 3px #000;
  width: 40px;
  height: 40px;
}
.tools a,
.recent a {
  color: #ffd97f;
}
.tools {
  gap: 24px;
}
.recent {
  font-size: 13px;
  color: #d8cdfc;
}
@media (max-width: 650px) and (orientation: portrait) {
  article {
    width: calc(50% - 6px);
  }
  img {
    height: clamp(45px, 8dvh, 84px);
  }
  .games {
    gap: 8px;
  }
  .tools,
  .filters,
  .games {
    margin-top: 12px;
  }
}
</style>
