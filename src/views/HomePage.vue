<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIntervalFn, useEventListener } from '@vueuse/core'
import PixelYard from '@/components/home/yard/PixelYard.vue'
import type { Actor } from '@/components/home/yard/pixels'
import ArcadeMenu from '@/components/home/ArcadeMenu.vue'
import ProfileCard from '@/components/home/ProfileCard.vue'
import ProjectRoom from '@/components/home/ProjectRoom.vue'
import SkillBag from '@/components/home/SkillBag.vue'
import { periodAt, periods } from '@/components/home/world'
import { homepageSourceTribute } from '@/data/homepage'
const titles = {
  arcade: 'Trò chơi & ứng dụng',
  profile: 'Giới thiệu Hà Chí Tú',
  skills: 'Túi kỹ năng',
  projects: 'Dự án của Tú',
  links: 'Hướng dẫn khám phá',
}
const router = useRouter(),
  route = useRoute()
const panels = Object.keys(titles) as (keyof typeof titles)[]
const panel = computed(() => panels.find((p) => p === route.query.room))
const dialog = ref<HTMLDialogElement>()
const hour = ref(new Date().getHours())
const override = ref<keyof typeof periods>()
const period = computed(() => override.value ?? periodAt(hour.value))
const bubble = ref('')
const pets = ref(0)
const speech = ref('')
let speechTimer: number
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
function interact(key: Exclude<Actor, 'lamp'>) {
  if (key === 'sky') return timeTravel()
  if (key === 'dog') return pet()
  const destination = {
    machine: 'arcade',
    house: 'projects',
    human: 'profile',
    bag: 'skills',
    sign: 'links',
  } as const
  open(destination[key])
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
  bubble.value = ''
  speech.value = replies[pets.value % replies.length] ?? 'CT ♥'
  clearTimeout(speechTimer)
  speechTimer = window.setTimeout(() => (speech.value = ''), 2600)
  pets.value++
  tone([988, 1319])
}
function open(room: keyof typeof titles) {
  speech.value = ''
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
  clearTimeout(speechTimer)
  void audio?.close()
})
</script>
<template>
  <main class="yard" :class="period">
    <PixelYard
      :speech="speech"
      @quiet="speech = ''"
      :period="period"
      :paused="!!panel"
      @activate="interact"
    />
    <output v-show="bubble" class="hint">{{ bubble }}</output>
    <dialog
      ref="dialog"
      :class="panel"
      :aria-label="panel ? titles[panel] : undefined"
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
        <button @click="open('projects')">Ngôi nhà · Dự án</button>
        <button @click="previewTime">Bầu trời · Đổi buổi trong ngày</button>
        <button v-if="override" @click="override = undefined">Giờ thực</button>
        <button :aria-pressed="sound" @click="toggle">{{ sound ? 'Tắt' : 'Bật' }} âm thanh</button>
        <p>
          Chạm vào sân để ném bóng cho CT, chạm vào CT để gãi tai. Chạm vào đèn trước hiên để bật
          hoặc tắt đèn.
        </p>

        <a :href="homepageSourceTribute.url" target="_blank" rel="noopener noreferrer"
          >♥ Tri ân J2TEAM Vibe ↗</a
        >
        <small>{{ homepageSourceTribute.description }}</small>
      </section>
      <ProfileCard v-else-if="panel === 'profile'" /><ProjectRoom
        v-else-if="panel === 'projects'"
      /><SkillBag v-else-if="panel === 'skills'" />
    </dialog>
  </main>
</template>
<style scoped src="./yard.css"></style>
