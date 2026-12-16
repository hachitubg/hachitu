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
.inventory {
  padding: 0 clamp(12px, 3vw, 26px) 18px;
}
h2 {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 48px 11px 16px;
  margin: 0 clamp(-26px, -3vw, -12px);
  background: #523052;
  border-bottom: 3px solid #ce815b;
  text-shadow: 2px 3px #180f28;
}
label {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0;
  font-size: 21px;
}
select {
  font: inherit;
  color: #ffe9be;
  border: 2px solid #976166;
  background: #21152f;
  padding: 5px 8px;
  min-width: 0;
}
label span {
  margin-left: auto;
  color: #ffd375;
  white-space: nowrap;
}
.slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
button {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 8px;
  padding: 12px 2px;
  background: #332443;
  border: 2px solid #846082;
  box-shadow:
    inset 0 0 0 3px #20162f,
    inset 0 7px #473053,
    0 3px #110d22;
  --size: clamp(34px, 5vw, 48px);
  line-height: 1;
  overflow-wrap: anywhere;
}
button:hover,
button[aria-pressed='true'] {
  color: #ffdc86;
  border-color: #ffd06a;
  background: #593447;
}
button[aria-pressed='true']:after {
  position: absolute;
  content: '';
  top: 6px;
  right: 6px;
  width: 7px;
  height: 7px;
  background: #ffe691;
  box-shadow:
    -3px 0 #fba64a,
    0 3px #fba64a;
}
button[aria-pressed='true'] .glyph {
  translate: 0 -3px;
}
.detail {
  margin-top: 17px;
  background: #141029;
  border: 2px solid #735776;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 12px 16px;
  min-height: 86px;
}
strong {
  color: #82f5cf;
  font-weight: 400;
}
p {
  font:
    14px/1.55 'Be Vietnam Pro',
    sans-serif;
  color: #fff1d7;
  margin-top: 3px;
}
@media (max-width: 535px) {
  label {
    gap: 6px;
    font-size: 18px;
  }
  select {
    padding: 6px;
  }
  .slots {
    gap: 7px;
  }
  button {
    padding: 6px 2px;
    font-size: 18px;
    min-height: 78px;
  }
  button span {
    max-width: 100%;
    min-width: 0;
  }
  .detail {
    --size: 28px;
    gap: 10px;
    padding: 10px;
  }
}
@media (max-width: 467px) {
  .detail {
    position: sticky;
    bottom: 0;
    z-index: 1;
    box-shadow: 0 7px 0 #24182e;
    min-height: 72px;
  }
  .slots button {
    gap: 4px;
  }

  .slots {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 365px) {
  label span {
    display: none;
  }
  .slots button {
    --size: 29px;
  }
  label {
    margin: 10px 0;
  }
  .detail {
    margin-top: 12px;
  }
}
</style>
