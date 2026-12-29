import { computed, ref, shallowRef, watch, onUnmounted } from 'vue'
import { useDocumentVisibility, usePreferredReducedMotion } from '@vueuse/core'
import {
  actor,
  apply,
  choose,
  coast,
  faces,
  legalMoves,
  newMatch,
  player,
  type Match,
  type Action,
  type Game,
  type Seat,
  type Skill,
} from './engine'

const storageKey = 'hachitu.boardGame.v1'
export const games: Game[] = ['horse', 'city']
export const skills: Record<Skill, string> = { easy: 'Dễ', normal: 'Vừa', hard: 'Khó' }
export const coin = (n: number) => n.toLocaleString('vi-VN')
export const botNames = ['Bạn', 'Bơ', 'Mây', 'Mít']
export function seats(count: number, color: number): Seat[] {
  return Array.from({ length: count }, (_, id) => ({
    name: botNames[id]!,
    color: (color + id * (count === 2 ? 2 : 1)) % 4,
    bot: id !== 0,
  }))
}
type Profile = {
  saves: Partial<Record<Game, Match>>
  last: Game
  sound: boolean
  fast: boolean
}
function readProfile(): Profile {
  const fresh: Profile = {
    saves: {},
    last: 'horse',
    sound: true,
    fast: false,
  }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || 'null') as Profile | null
    if (!data?.saves || typeof data.saves !== 'object') return fresh
    for (const mode of games) {
      const m = data.saves[mode]
      if (
        m &&
        (m.version !== 1 ||
          m.mode !== mode ||
          m.phase === 'done' ||
          !m.players?.[actor(m)] ||
          m.lots?.length !== coast.length ||
          !m.log?.length)
      )
        delete data.saves[mode]
    }
    return { ...fresh, ...data, last: data.last === 'city' ? 'city' : 'horse' }
  } catch {
    return fresh
  }
}
// Short percussive effects only. Unlock audio on a click, including when resuming a game.
function useEffects() {
  let audio: AudioContext | undefined
  function play(kind: 'step' | 'roll' | 'win' | 'click') {
    if (!window.AudioContext || document.hidden) return
    try {
      audio ??= new AudioContext()
      const ctx = audio
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      const times =
        kind === 'roll' ? [0, 0.05, 0.135, 0.205] : kind === 'win' ? [0, 0.09, 0.18] : [0]
      for (const t of times) {
        const start = ctx.currentTime + t
        const gain = ctx.createGain(),
          osc = ctx.createOscillator()
        const hz = { step: 380, roll: 710, win: 1040, click: 565 }[kind]
        osc.frequency.setValueAtTime(hz * (0.9 + Math.random() * 0.2), start)
        osc.frequency.exponentialRampToValueAtTime(
          hz * (kind === 'win' ? 1.8 : 0.28),
          start + 0.055,
        )
        gain.gain.setValueAtTime(0.001, start)
        gain.gain.exponentialRampToValueAtTime(kind === 'step' ? 0.06 : 0.095, start + 0.006)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (kind === 'win' ? 0.17 : 0.085))
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + 0.18)
      }
    } catch {
      /* Some embedded browsers disable audio. */
    }
  }
  onUnmounted(() => {
    void audio?.close()
  })
  return play
}
export type Motion = { seat: number; id: number; step: number }
export type Panel = '' | 'setup' | 'rules' | 'pause' | 'lot' | 'manage' | 'history' | 'result'
export function useClub() {
  const profile = ref(readProfile())
  const saved = ref(true)
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(profile.value))
      saved.value = true
    } catch {
      saved.value = false
    }
  }
  const visible = useDocumentVisibility()
  const reduced = usePreferredReducedMotion()
  const play = useEffects()
  function effect(kind: Parameters<typeof play>[0] = 'click') {
    if (profile.value.sound) play(kind)
  }
  function toggle(pref: 'sound' | 'fast') {
    profile.value[pref] = !profile.value[pref]
    persist()
    effect()
  }
  const initial = profile.value.last
  const match = shallowRef<Match>(
    profile.value.saves[initial] ?? newMatch(initial, true, 'normal', seats(2, 0)),
  )
  const panel = ref<Panel>('')
  const dice = ref<number[]>(match.value.dice)
  const rolling = ref(false)
  const motion = shallowRef<Motion>()
  const busy = ref(false)
  const decider = computed(() => actor(match.value))
  const mover = computed(() => match.value.players[decider.value]!)
  const choices = computed(() => legalMoves(match.value))
  // Several horses still in the stable can represent exactly the same move.
  const forced = computed(() => {
    const [first, ...rest] = choices.value
    return first && rest.every((x) => x.dest === first.dest && x.from === first.from)
      ? first
      : undefined
  })
  const manual = computed(
    () => !mover.value.bot && !forced.value && !busy.value && match.value.phase !== 'done',
  )
  let generation = 0
  function cancel() {
    generation++
    busy.value = false
    rolling.value = false
    motion.value = undefined
    panel.value = ''
  }
  function enter(m: Match) {
    cancel()
    match.value = m
    profile.value.saves[m.mode] = m
    dice.value = m.dice
    profile.value.last = m.mode
    effect()
    persist()
  }
  function start(mode: Game, quick = true, skill: Skill = 'normal', people = seats(2, 0)) {
    enter(newMatch(mode, quick, skill, people))
  }
  function switchGame(mode: Game) {
    if (mode === match.value.mode && match.value.phase !== 'done') return
    const table = profile.value.saves[mode]
    if (table) enter(table)
    else start(mode)
  }
  function replay() {
    const m = match.value!
    start(
      m.mode,
      m.quick,
      m.skill,
      m.players.map(({ color, name, bot }) => ({ color, name, bot })),
    )
  }
  function finish(m: Match) {
    delete profile.value.saves[m.mode]
    panel.value = 'result'
    effect('win')
  }
  const fast = computed(
    () => profile.value.fast || match.value.players.every((p) => p.out || p.bot),
  )
  const wait = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms / (fast.value ? 2 : 1)))
  // Only the active table can commit the end of an animation.
  async function perform(action: Action) {
    const m = match.value
    if (!m || panel.value || busy.value || m.phase === 'done') return
    const next: Match = JSON.parse(JSON.stringify(m))
    if (!apply(next, action)) return
    const thisGame = generation
    busy.value = true
    // Remember the accepted action even if the user switches tables during its animation.
    if (next.phase !== 'done') {
      profile.value.saves[next.mode] = next
      persist()
    }
    if (action.type === 'roll') {
      dice.value = next.dice
      rolling.value = true
      effect('roll')
      await wait(reduced.value === 'reduce' ? 65 : 395)
      if (thisGame !== generation) return
      rolling.value = false
      await wait(85)
    } else effect()
    if (thisGame !== generation) return
    if ((action.type === 'roll' && m.mode === 'city') || action.type === 'move') {
      const horse = action.type === 'move' ? action.id : -1
      const from = horse < 0 ? player(m).pos : player(m).horses[horse]!
      const length =
        horse < 0
          ? faces(next) + (coast[(from + faces(next)) % coast.length]?.kind === 'boat' ? 3 : 0)
          : next.players[m.turn]!.horses[horse]! - from
      if (reduced.value !== 'reduce') {
        for (let i = 1; i <= length; i++) {
          if (thisGame !== generation) return
          motion.value = {
            seat: m.turn,
            id: horse,
            step: horse < 0 ? (from + i) % coast.length : from + i,
          }
          if (!fast.value || i % 2) effect('step')
          await wait(horse < 0 ? 73 : 91)
        }
        if (horse < 0 && next.turn !== m.turn) await wait(210)
      }
    }
    if (thisGame !== generation) return
    match.value = next
    motion.value = undefined
    if (next.phase === 'done') {
      finish(next)
      persist()
    }
    busy.value = false
  }
  function act(action: Action) {
    if (manual.value) void perform(action)
  }
  function primary() {
    if (match.value.phase === 'roll') act({ type: 'roll' })
  }
  watch(
    [match, panel, busy, visible, fast],
    ([m, open, animating, visibility, quick], _, cleanup) => {
      if (open || animating || visibility === 'hidden' || m.phase === 'done') return
      const bot = m.players[actor(m)]!.bot
      const only = forced.value
      if (!bot && !only) return
      const delay = only ? 225 : m.phase === 'roll' ? 370 : m.phase === 'move' ? 310 : 610
      const timer = setTimeout(
        () => {
          if (match.value !== m || panel.value || document.hidden) return
          void perform(only ? { type: 'move', id: only.id } : choose(m))
        },
        quick ? delay / 2 : delay,
      )
      cleanup(() => clearTimeout(timer))
    },
    { immediate: true },
  )
  onUnmounted(cancel)
  return {
    profile,
    toggle,
    forced,
    saved,
    match,
    panel,
    mover,
    manual,
    decider,
    busy,
    dice,
    rolling,
    motion,
    fast,
    start,
    switchGame,
    replay,
    act,
    primary,
  }
}
