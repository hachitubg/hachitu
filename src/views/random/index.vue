<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from 'vue'
import { useStorage } from '@vueuse/core'
import { Icon } from '@iconify/vue'
import { sound, tone } from './play'
import MotionToggle from '@/components/MotionToggle.vue'
import { useMotion } from '@/composables/useMotion'
import Basics from './RandomBasics.vue'
const { reduced } = useMotion()
const Machine = defineAsyncComponent(() => import('./NumberMachine.vue'))
const Coin = defineAsyncComponent(() => import('./RandomCoin.vue'))
const Cards = defineAsyncComponent(() => import('./RandomCards.vue'))
const Contest = defineAsyncComponent(() => import('./RandomContest.vue'))
const menu = ['Tung xu', 'Quay số', 'Danh sách', 'Bốc bài', 'Xúc xắc 3D']
const mode = ref(-1),
  sub = ref('')
const title = computed(() => sub.value || menu[mode.value] || 'Random')
const history = useStorage<{ name: string; value: string; time: string }[]>('random.history', [])
const dialog = ref<HTMLDialogElement>()
function record(value: string) {
  history.value = [
    { name: title.value, value, time: new Date().toLocaleString('vi-VN') },
    ...history.value,
  ].slice(0, 40)
}
function back() {
  if (sub.value) sub.value = ''
  else mode.value = -1
}
function toggleSound() {
  sound.value = !sound.value
  tone()
}
</script>
<template>
  <main class="random" :class="{ reduced }">
    <div class="shell">
      <header>
        <RouterLink v-if="mode < 0" to="/" aria-label="Về HACHITU"
          ><img src="/icons/random/180.png" alt=""
        /></RouterLink>
        <button v-else aria-label="Quay lại" @click="back">←</button>
        <div class="mode-name">
          <h1>{{ title }}</h1>
          <MotionToggle />
        </div>
        <button aria-label="Âm thanh" :aria-pressed="sound" @click="toggleSound">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 9h4l5-5v16l-5-5H3Z" />
            <path :d="sound ? 'M16 8q4 4 0 8M19 4q7 8 0 16' : 'M16 9l6 6m0-6-6 6'" />
          </svg>
        </button>
        <button aria-label="Lịch sử" @click="dialog?.showModal()">
          <Icon icon="lucide:history" />
        </button>
      </header>
      <template v-if="mode < 0">
        <nav aria-label="Trò chơi">
          <button v-for="(item, i) in menu" :key="item" :class="'pick' + i" @click="mode = i">
            <template v-if="i === 2">
              <img class="art" src="/random/home.webp" alt="" width="475" height="268" />
              <span class="shine" aria-hidden="true">✦</span>
              <span class="caption"
                ><b>{{ item }}</b
                ><small>Đua thú · Thả bi · Vòng quay · Lật ô</small></span
              >
            </template>
            <template v-else
              ><span aria-hidden="true" class="loot" :class="'item' + [0, 2, 3, 4, 5][i]" />{{
                item
              }}</template
            >
            <span class="chev" aria-hidden="true">›</span>
          </button>
        </nav>
      </template>
      <Contest v-else-if="mode === 2" v-model="sub" @result="record" />
      <Cards v-else-if="mode === 3" @result="record" />
      <Coin v-else-if="mode === 0" @result="record" />
      <Machine v-else-if="mode === 1" @result="record" />
      <Basics v-else @result="record" />
      <dialog ref="dialog">
        <div class="line">
          <h2>Lịch sử</h2>
          <button @click="dialog?.close()">Đóng</button>
        </div>
        <p v-if="!history.length">Chưa có kết quả.</p>
        <div v-for="(row, i) in history" :key="i" class="log">
          <small>{{ row.name }} · {{ row.time }}</small
          >{{ row.value }}
        </div>
        <button v-if="history.length" @click="history = []">Xóa lịch sử</button>
      </dialog>
    </div>
  </main>
</template>
<style src="./style.css"></style>
