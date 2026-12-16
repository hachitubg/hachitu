<script setup lang="ts">
import { ref, computed } from 'vue'
import { inventory } from './world'
const group = ref('Backend')
const selected = ref('')
const items = computed(() => Object.entries(inventory[group.value] ?? {}))
</script>
<template>
  <section class="inventory">
    <h2>Túi kỹ năng</h2>
    <label
      >Nhóm kỹ năng
      <select v-model="group" @change="selected = ''">
        <option v-for="(_, name) in inventory" :key="name">{{ name }}</option>
      </select></label
    >
    <div class="slots">
      <button
        v-for="([name, info], i) in items"
        :key="name"
        :title="info"
        :aria-pressed="name === selected"
        @click="selected = name"
      >
        <img :src="'/world/item' + (i % 6) + '.webp'" alt="" />{{ name }}
      </button>
    </div>
    <p aria-live="polite">
      {{ selected ? inventory[group]?.[selected] : 'Chọn một vật phẩm để xem công dụng.' }}
    </p>
  </section>
</template>
<style scoped>
.inventory {
  padding: 24px 5%;
  background: radial-gradient(ellipse at top, #463166, #19112e);
  text-align: center;
}
h2 {
  font-size: clamp(22px, 3vw, 28px);
}
label {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: center;
  font-size: 14px;
  margin: 12px 0 16px;
}
select {
  background: #211534;
  border: 1px solid #9f82d4;
  padding: 8px 13px;
  border-radius: 8px;
  color: #ffdf90;
  font-weight: bold;
}
.slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
button {
  display: grid;
  align-items: center;
  justify-items: center;
  gap: 6px;
  font-weight: 700;
  background: linear-gradient(145deg, #44305d, #1c132e);
  border: 2px solid #806091;
  box-shadow:
    inset 0 0 0 3px #231735,
    0 3px #110b23;
  border-radius: 10px;
  padding: 10px 2px;
  font-size: clamp(11px, 2.7vw, 14px);
  overflow-wrap: anywhere;
}
img {
  height: clamp(46px, 10dvh, 86px);
  image-rendering: pixelated;
  border-radius: 6px;
}
button:hover,
button[aria-pressed='true'] {
  border-color: #ffd16e;
  background: #56355f;
}
p {
  margin-top: 18px;
  color: #9cf7df;
  line-height: 1.5;
  font-size: 14px;
  min-height: 3em;
}
</style>
