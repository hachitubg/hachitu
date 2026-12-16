<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIntervalFn, useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import ArcadeMenu from '@/components/home/ArcadeMenu.vue'
import CabinRoom from '@/components/home/CabinRoom.vue'
import { periodAt, periods } from '@/components/home/world'
import { homepageSourceTribute } from '@/data/homepage'
import { REPO_URL } from '@/data/constants'
const router = useRouter(),
  route = useRoute()
const panels = ['arcade', 'profile', 'skills', 'projects', 'links']
const panel = computed(() => panels.find((p) => p === route.query.room))
const dialog = ref<HTMLDialogElement>()
const hour = ref(new Date().getHours())
const override = ref<keyof typeof periods>()
const period = computed(() => override.value ?? periodAt(hour.value))
const bubble = ref('')
const pets = ref(0)
let timeout: number
function hint(s: string) {
  bubble.value = s
  clearTimeout(timeout)
  timeout = window.setTimeout(() => (bubble.value = ''), 2600)
}
function clock() {
  if (periodAt(hour.value) !== periodAt(new Date().getHours())) override.value = undefined
  hour.value = new Date().getHours()
}
useIntervalFn(clock, 15000)
useEventListener(document, 'visibilitychange', clock)
function previewTime() {
  close()
  timeTravel()
}
function timeTravel() {
  const times = Object.keys(periods) as (keyof typeof periods)[]
  const next = times[(times.indexOf(period.value) + 1) % times.length]
  override.value = next === periodAt(hour.value) ? undefined : next
  hint(periods[period.value] + (override.value ? ' · Xem thử' : ' · Giờ hiện tại'))
}
const motion = usePreferredReducedMotion()
let lastSpark = 0
function sparkle(event: PointerEvent) {
  const burst = event.type === 'pointerdown'
  if (motion.value === 'reduce' || panel.value || (!burst && event.timeStamp - lastSpark < 75))
    return
  lastSpark = event.timeStamp
  const stage = event.currentTarget as HTMLElement
  const bounds = stage.getBoundingClientRect()
  const count = burst ? 9 : 1
  for (let i = 0; i < count; i++) {
    const star = document.createElement('i')
    star.className = 'spark'
    star.setAttribute('aria-hidden', 'true')
    star.style.left = event.clientX - bounds.left + 'px'
    star.style.top = event.clientY - bounds.top + 'px'
    star.style.background = ['#fffac8', '#6cffe6', '#ff92cf'][i % 3] ?? 'white'
    stage.append(star)
    const angle = (i * Math.PI * 2) / count
    const dx = burst ? Math.cos(angle) * 46 : 0
    const dy = burst ? Math.sin(angle) * 46 : -24
    const animation = star.animate(
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0 },
      ],
      { duration: burst ? 550 : 400, easing: 'ease-out' },
    )
    animation.onfinish = () => star.remove()
  }
}
const sound = ref(false)
let audio: AudioContext | undefined
function tone(notes: number[]) {
  if (!sound.value || !audio) return
  const ctx = audio
  notes.forEach((hz, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + i * 0.13
    o.frequency.value = hz
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.07, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.9)
  })
}
function toggle() {
  if (!window.AudioContext) {
    hint('Trình duyệt chưa hỗ trợ âm thanh')
    return
  }
  audio ??= new AudioContext()
  sound.value = !sound.value
  if (sound.value) {
    void audio.resume()
    tone([392, 494, 587])
  } else void audio.suspend()
}
function pet() {
  const replies = [
    'Gâu gâu! Mình là CT ♥',
    'CT thích được gãi tai!',
    'CT tặng bạn một dấu chân 🐾',
    'Đi chơi cùng CT nhé!',
  ]
  hint(replies[pets.value % replies.length] ?? 'CT ♥')
  pets.value++
  tone([988, 1319])
}
function open(room: string) {
  bubble.value = ''
  tone([523, 659])
  const loc = { query: { ...route.query, room } }
  if (panel.value) void router.replace(loc)
  else void router.push({ ...loc, state: { fromYard: true } })
}
function close() {
  if (window.history.state?.fromYard) router.back()
  else void router.replace({ query: { ...route.query, room: undefined } })
}
function sync() {
  if (dialog.value) dialog.value.scrollTop = 0
  if (panel.value && !dialog.value?.open) dialog.value?.showModal()
  if (!panel.value) dialog.value?.close()
}
onMounted(sync)
watch(panel, sync, { flush: 'post' })
onBeforeUnmount(() => {
  clearTimeout(timeout)
  void audio?.close()
})
</script>
<template>
  <main class="yard" :class="period">
    <div class="stage" :class="{ paused: panel }" @pointermove="sparkle" @pointerdown="sparkle">
      <picture
        ><source media="(max-aspect-ratio: 4/5)" :srcset="'/world/' + period + '-m.webp'" />
        <img
          class="land"
          :src="'/world/' + period + '.webp'"
          alt="Tú và CT ngồi trên đồi giữa máy chơi game và ngôi nhà gỗ."
          fetchpriority="high"
      /></picture>
      <div class="air" aria-hidden="true">
        <i
          v-for="n in 19"
          :key="n"
          :style="{
            left: ((n * 29) % 99) + '%',
            top: 47 + ((n * 17) % 49) + '%',
            animationDelay: -n * 0.73 + 's',
          }"
        />
        <i
          v-for="n in 10"
          :key="'leaf' + n"
          class="leaf"
          :style="{
            left: ((n * 17) % 42) + '%',
            animationDelay: -n * 2.1 + 's',
            animationDuration: 10 + (n % 4) * 2 + 's',
          }"
        />
        <b class="river"
          ><i
            v-for="n in 9"
            :key="n"
            :style="{
              top: n * 10 + '%',
              left: ((n * 29) % 80) + '%',
              animationDelay: -n * 0.36 + 's',
            }"
        /></b>
        <b class="lamp" /><b class="smoke" />
        <b v-if="period === 'night'" class="meteor" />
        <template v-else-if="period === 'day'"><b class="cloud" /><b class="cloud far" /></template>
        <template v-else
          ><b
            v-for="n in 4"
            :key="n"
            class="bird"
            :style="{ animationDelay: -n * 0.6 + 's', top: 21 + Math.abs(n - 2) * 2 + '%' }"
        /></template>
      </div>
      <button class="spot machine" aria-label="Chơi game và mở ứng dụng" @click="open('arcade')">
        <svg class="rim" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            id="cabinet"
            pathLength="100"
            d="M6 88V18L35 2L87 5V19L80 24L85 51L99 60V70H95V96L43 99L15 94"
          />
          <use href="#cabinet" />
        </svg>
        <i class="screen" /><i class="keys" /><i class="beacon" />
      </button>
      <button class="spot house" aria-label="Vào nhà" @click="open('profile')">
        <i class="door"><i class="beacon" /></i><i class="window-light" />
      </button>
      <button class="spot human" aria-label="Hồ sơ Tú" @click="open('profile')">
        <i class="glint" />
      </button>
      <button class="spot bag" aria-label="Balo kỹ năng" @click="open('skills')">
        <i class="glint" />
      </button>
      <button class="spot dog" aria-label="Vuốt ve CT" @click="pet">
        <svg class="tail" :key="'tail' + pets" viewBox="0 0 20 26" aria-hidden="true">
          <path fill="#a05435" d="M7 25v-4H4v-4H2V7h3V4h9v4h3v8h-3v5h-2v4Z" />
          <path fill="#ffd28d" d="M8 23v-4H6v-4H4V7h3V4h6v4h2v8h-3v4h-2v3Z" />
          <path fill="#fff1c5" d="M4 13V7h3V4h6v4h-3v3H7v2Z" /></svg
        ><i class="glint" /><strong v-if="pets" :key="pets" aria-hidden="true">♥</strong>
      </button>
      <button class="spot sky" aria-label="Thử chuyển buổi trong ngày" @click="timeTravel">
        <i class="glint" />
      </button>
      <button class="sign" aria-label="Mã nguồn và tri ân" @click="open('links')">
        <svg viewBox="0 0 84 54" aria-hidden="true">
          <path
            fill="#94542e"
            stroke="#351835"
            stroke-width="3"
            d="M34 51V4h10v47M3 10h63l14 12-14 12H3Z"
          />
          <path fill="#ffd574" d="M5 11h60v2H5zm38 9h16v-5l9 7-9 7v-5H43z" />
          <g fill="#ffda91">
            <circle cx="18" cy="20" r="2.5" />
            <circle cx="24" cy="17" r="2.5" />
            <circle cx="30" cy="17" r="2.5" />
            <circle cx="36" cy="20" r="2.5" />
            <ellipse cx="27" cy="26" rx="7" ry="4" />
          </g>
        </svg>
      </button>
    </div>
    <header>
      <button class="brand" @click="open('links')" aria-label="HACHITU · Mã nguồn">
        <svg viewBox="0 0 22 16" aria-hidden="true">
          <path
            fill="#ffe0a7"
            d="M5 2h3V0h6v2h3v2h3v3h2v6h-4V8h-1v6h-3v2H8v-2H5V8H4v5H0V7h2V4h3z"
          />
          <path fill="#231232" d="M7 6h2v3H7zm6 0h2v3h-2zm-4 4h4v2h-1v1h-2v-1H9z" /></svg
        >HACHITU
      </button>
      <div class="controls">
        <button v-if="override" @click="override = undefined">Giờ thực</button>
        <button
          :aria-pressed="sound"
          :aria-label="sound ? 'Tắt âm thanh' : 'Bật âm thanh'"
          @click="toggle"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor" />
            <path :d="sound ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'm16 9 6 6m0-6-6 6'" />
          </svg>
        </button>
      </div>
    </header>
    <button class="guide" aria-label="Hướng dẫn khám phá" @click="open('links')">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="10" />
        <path fill="currentColor" d="M17 7l-3 7-7 3 3-7z" />
      </svg>
    </button>
    <output v-show="bubble" class="hint">{{ bubble }}</output>
    <dialog
      ref="dialog"
      :class="{ inside: panel && panel !== 'arcade' && panel !== 'links' }"
      :aria-label="panel === 'arcade' ? 'Trò chơi & ứng dụng' : 'Nhà của Tú và CT'"
      @cancel.prevent="close"
      @click.self="close"
    >
      <button class="exit" aria-label="Đóng" @click="close">×</button>
      <ArcadeMenu v-if="panel === 'arcade'" />
      <section v-else-if="panel === 'links'" class="links">
        <h2>Nhà của Tú và CT</h2>
        <button @click="open('arcade')">Máy game · Trò chơi & ứng dụng</button>
        <button @click="open('profile')">Tú · Hồ sơ cá nhân</button>
        <button @click="open('skills')">Balo · Kho kỹ năng</button>
        <button @click="open('projects')">Website mình đã làm</button>
        <button @click="previewTime">Bầu trời · Đổi buổi trong ngày</button>
        <p>Thử vuốt ve CT trên ghế gỗ nhé!</p>
        <a :href="REPO_URL" target="_blank" rel="noopener noreferrer">GitHub HACHITU ↗</a>
        <a :href="homepageSourceTribute.url" target="_blank" rel="noopener noreferrer"
          >♥ Tri ân J2TEAM Vibe ↗</a
        >
        <small>{{ homepageSourceTribute.description }}</small>
      </section>
      <CabinRoom v-else-if="panel" :tab="panel" @change="open" />
    </dialog>
  </main>
</template>
<style scoped src="./yard.css"></style>
