import { useMotion } from '@/composables/useMotion'
import { ref, onBeforeUnmount } from 'vue'
import { useStorage } from '@vueuse/core'
export const sound = useStorage('random.sound', true)
let audio: AudioContext | undefined
export function tone(hz = 520, duration = 0.07) {
  if (!sound.value || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  const o = audio.createOscillator(),
    g = audio.createGain()
  o.frequency.value = hz
  o.connect(g).connect(audio.destination)
  g.gain.setValueAtTime(0.05, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration)
  o.start()
  o.stop(audio.currentTime + duration)
}
export function usePlay(result: (s: string) => void) {
  const busy = ref(false),
    paused = ref(false),
    { reduced } = useMotion()
  let frame = 0,
    elapsed = 0,
    prev = 0,
    finish = false
  function play(ms: number, update: (p: number) => void, done: () => string) {
    if (busy.value) return
    busy.value = true
    paused.value = false
    finish = false
    elapsed = 0
    prev = performance.now()
    tone(400)
    function step(now: number) {
      if (paused.value && !finish) {
        prev = now
        frame = requestAnimationFrame(step)
        return
      }
      elapsed += Math.max(0, Math.min(65, now - prev))
      prev = now
      const p = finish || reduced.value ? 1 : Math.min(1, elapsed / ms)
      update(p)
      if (p < 1) frame = requestAnimationFrame(step)
      else {
        busy.value = false
        paused.value = false
        result(done())
        tone(880, 0.28)
      }
    }
    frame = requestAnimationFrame(step)
  }
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return {
    busy,
    play,
    cancel: () => {
      cancelAnimationFrame(frame)
      busy.value = false
    },
    paused,
    skip: () => {
      finish = true
    },
  }
}
