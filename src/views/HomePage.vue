<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIntervalFn, useEventListener } from '@vueuse/core'
import MotionToggle from '@/components/MotionToggle.vue'
import { useMotion } from '@/composables/useMotion'
import SkyTitle from '@/components/home/SkyTitle.vue'
import PixelIcon from '@/components/home/PixelIcon.vue'
import PixelYard from '@/components/home/yard/PixelYard.vue'
import type { Actor } from '@/components/home/yard/pixels'
import ArcadeMenu from '@/components/home/ArcadeMenu.vue'
import ProfileCard from '@/components/home/ProfileCard.vue'
import ProjectRoom from '@/components/home/ProjectRoom.vue'
import SkillBag from '@/components/home/SkillBag.vue'
import { periodAt, periods } from '@/components/home/world'
import { homepageSourceTribute } from '@/data/homepage'
const { reduced } = useMotion()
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
  const loc = { query: { ...route.query, room, view: undefined } }
  if (panel.value) void router.replace(loc)
  else void router.push({ ...loc, state: { fromYard: true } })
}
function close() {
  if (window.history.state?.fromYard) router.back()
  else void router.replace({ query: { ...route.query, room: undefined, view: undefined } })
}
function sync() {
  if (!ready.value) return
  dialog.value?.querySelector('section')?.scrollTo(0, 0)
  if (panel.value) {
    if (!dialog.value?.open) dialog.value?.showModal()
    else dialog.value.querySelector<HTMLButtonElement>('.exit')?.focus({ preventScroll: true })
  }
  if (!panel.value) dialog.value?.close()
}
const ready = ref(false)
function showYard() {
  ready.value = true
  sync()
}
watch(panel, sync, { flush: 'post' })
onBeforeUnmount(() => {
  clearTimeout(timeout)
  clearTimeout(speechTimer)
  void audio?.close()
})
</script>
<template>
  <main class="yard" :class="[period, { animated: !reduced }]">
    <PixelYard
      :speech="speech"
      @ready="showYard"
      @quiet="speech = ''"
      :period="period"
      :paused="!!panel"
      @activate="interact"
    />
    <SkyTitle @guide="open('links')" />
    <MotionToggle />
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
        <h2><img src="/favicon.svg?v=ct" width="34" height="34" alt="" />Hướng dẫn khám phá</h2>
        <p>Chạm vào đồ vật trong sân hoặc chọn ngay bên dưới.</p>
        <button @click="open('arcade')">
          <PixelIcon name="pad" />Máy game · Trò chơi và ứng dụng
        </button>
        <button @click="open('profile')"><PixelIcon name="gem" />Nhân vật · Hồ sơ của Tú</button>
        <button @click="open('skills')"><PixelIcon name="bag" />Balo · Kỹ năng</button>
        <button @click="open('projects')"><PixelIcon name="map" />Ngôi nhà · Dự án của Tú</button>
        <button @click="previewTime">
          <PixelIcon name="clock" />Bầu trời · Đổi buổi trong ngày
        </button>
        <button v-if="override" @click="override = undefined">
          <PixelIcon name="clock" />Theo giờ hiện tại
        </button>
        <button :aria-pressed="sound" @click="toggle">
          <PixelIcon name="music" />{{ sound ? 'Tắt' : 'Bật' }} âm thanh
        </button>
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
