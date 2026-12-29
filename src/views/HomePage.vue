<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIntervalFn, useEventListener } from '@vueuse/core'
import { finishSplash } from '@/utils/splash'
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
  if (panel.value) finishSplash()
  dialog.value?.querySelector('section')?.scrollTo(0, 0)
  if (panel.value) {
    if (!dialog.value?.open) dialog.value?.showModal()
    else dialog.value.querySelector<HTMLButtonElement>('.exit')?.focus({ preventScroll: true })
  }
  if (!panel.value) dialog.value?.close()
}
// Opening an app or a direct room link must never depend on the decorative images.
const ready = ref(false)
const failed = ref(false)
let loadTimer: number
function showYard() {
  clearTimeout(loadTimer)
  ready.value = true
  finishSplash()
}
function showFallback() {
  clearTimeout(loadTimer)
  failed.value = true
  finishSplash()
}
onMounted(() => {
  sync()
  if (!panel.value && !failed.value) loadTimer = window.setTimeout(finishSplash, 6000)
})
watch(panel, sync, { flush: 'post' })
onBeforeUnmount(() => {
  clearTimeout(loadTimer)
  clearTimeout(timeout)
  clearTimeout(speechTimer)
  void audio?.close()
})
</script>
<template>
  <main class="yard" :class="period">
    <PixelYard
      v-if="!failed"
      :inert="!ready"
      @failed="showFallback"
      :speech="speech"
      @ready="showYard"
      @quiet="speech = ''"
      :period="period"
      :paused="!!panel"
      @activate="interact"
    />
    <nav v-if="failed || !ready" class="yard-fallback links" aria-label="Lối vào HACHITU">
      <div>
        <strong>HACHITU</strong>
        <p role="status">{{ failed ? 'Chưa tải được ảnh sân nhà.' : 'Đang tải ảnh sân nhà…' }}</p>
        <button @click="open('arcade')"><PixelIcon name="pad" />{{ titles.arcade }}</button>
        <button @click="open('projects')"><PixelIcon name="map" />{{ titles.projects }}</button>
        <button @click="open('links')"><PixelIcon name="gem" />{{ titles.links }}</button>
        <a v-if="failed" href="/">Tải lại sân nhà</a>
      </div>
    </nav>
    <SkyTitle v-else @guide="open('links')" />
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
        <p>
          {{
            failed ? 'Chọn một mục bên dưới.' : 'Chạm vào đồ vật trong sân hoặc chọn ngay bên dưới.'
          }}
        </p>
        <button @click="open('arcade')">
          <PixelIcon name="pad" />Máy game · Trò chơi và ứng dụng
        </button>
        <button @click="open('profile')"><PixelIcon name="gem" />Nhân vật · Hồ sơ của Tú</button>
        <button @click="open('skills')"><PixelIcon name="bag" />Balo · Kỹ năng</button>
        <button @click="open('projects')"><PixelIcon name="map" />Ngôi nhà · Dự án của Tú</button>
        <button v-if="!failed" @click="previewTime">
          <PixelIcon name="clock" />Bầu trời · Đổi buổi trong ngày
        </button>
        <button v-if="override && !failed" @click="override = undefined">
          <PixelIcon name="clock" />Theo giờ hiện tại
        </button>
        <button :aria-pressed="sound" @click="toggle">
          <PixelIcon name="music" />{{ sound ? 'Tắt' : 'Bật' }} âm thanh
        </button>
        <p v-if="!failed">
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
