<script setup lang="ts">
import { ref, computed } from 'vue'
import PixelIcon from './PixelIcon.vue'
import { inventory } from './world'
const group = ref('Backend')
const selected = ref('')
const items = computed(() => Object.entries(inventory[group.value] ?? {}))
const glyphs: Record<string, string[]> = {
  Backend: ['coffee', 'leaf', 'potion', 'bolt', 'gem', 'book'],
  'Dữ liệu': ['bolt', 'gem', 'book', 'gem', 'map', 'book', 'potion', 'book'],
  'Hạ tầng': ['wallet', 'gem', 'coffee', 'bolt', 'bag', 'map', 'bolt'],
  AI: ['potion', 'camera', 'bolt', 'gem'],
  Web: ['leaf', 'book', 'potion', 'gem', 'bolt'],
}
const accents = [
  '#ffc762',
  '#9ee384',
  '#80dfff',
  '#ff8495',
  '#cfa2ff',
  '#ffa665',
  '#72efcd',
  '#ffacee',
]
</script>
<template>
  <section class="inventory">
    <h2><PixelIcon name="bag" />Túi kỹ năng</h2>
    <label
      >Nhóm kỹ năng
      <select v-model="group" @change="selected = ''">
        <option v-for="(_, name) in inventory" :key="name">{{ name }}</option></select
      ><span>{{ items.length }} món</span></label
    >
    <div class="slots">
      <button
        v-for="([name, info], i) in items"
        :key="name"
        :title="info"
        :aria-pressed="name === selected"
        @click="selected = name"
      >
        <PixelIcon :name="glyphs[group]?.[i] ?? 'gem'" :color="accents[i]" /><span>{{ name }}</span>
      </button>
    </div>
    <div class="detail" aria-live="polite">
      <PixelIcon
        v-if="selected"
        :name="glyphs[group]?.[items.findIndex(([name]) => name === selected)] ?? 'gem'"
      />
      <PixelIcon v-else name="bag" />
      <div>
        <strong>{{ selected || group }}</strong>
        <p>
          {{ selected ? inventory[group]?.[selected] : 'Chọn một vật phẩm để xem công dụng.' }}
        </p>
      </div>
    </div>
  </section>
</template>
<style scoped>
label,
.detail {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--color-text-secondary);
  font-size: 14px;
}
label {
  flex-wrap: wrap;
  margin: 18px 0;
}
select {
  flex: 1;
  color: var(--color-text-primary);
}
.slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
.slots button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: white;
  box-shadow: 0 3px 0 #dcd5ed;
  min-height: 96px;
  padding: 10px 4px;
  border: 1px solid var(--color-border-default);
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
  --size: 30px;
}
button:hover,
button[aria-pressed='true'] {
  border-color: var(--color-accent-coral);
  background: var(--color-bg-elevated);
  color: var(--color-accent-coral);
}
.detail {
  padding: 16px;
  margin-top: 18px;
  border-radius: 12px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  min-height: 90px;
}
strong {
  color: var(--color-text-primary);
  font-size: 16px;
}
@media (max-width: 480px) {
  .slots {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .slots button {
    font-size: 14px;
    min-height: 72px;
    gap: 6px;
    --size: 25px;
  }
  label {
    gap: 6px;
  }
  label span {
    display: none;
  }
}
@media (max-height: 700px) {
  .slots button {
    flex-direction: row;
    min-height: 54px;
    --size: 22px;
  }
  .detail {
    padding: 10px;
    margin-top: 12px;
    min-height: 70px;
  }
  label {
    margin: 12px 0;
  }
}
</style>
