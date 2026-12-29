import { computed, ref, shallowRef, watch, onUnmounted } from 'vue'
import { useDocumentVisibility, useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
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
export const styles = [
  { name: 'Ngà voi', stars: 0, key: 'ivory' },
  { name: 'San hô', stars: 1, key: 'coral' },
  { name: 'Đại dương', stars: 3, key: 'ocean' },
  { name: 'Hoàng kim', stars: 7, key: 'sun' },
] as const
type Skin = (typeof styles)[number]
export const games: Game[] = ['horse', 'city']
export const skills: Record<Skill, string> = { easy: 'Dễ', normal: 'Vừa', hard: 'Khó' }
export const art = { horse: '/board-game/ponies.webp', city: '/board-game/capital.webp' }
export const coin = (n: number) => n.toLocaleString('vi-VN')
export const botNames = ['Bạn', 'Bơ', 'Mây', 'Mít']
export function seats(count: number, color: number): Seat[] {
  return Array.from({ length: count }, (_, id) => ({
    name: botNames[id]!,
    color: (color + id * (count === 2 ? 2 : 1)) % 4,
    bot: id !== 0,
  }))
}
type Result = { game: Game; date: string; winner: string; won: boolean }
type Profile = {
  saves: Partial<Record<Game, Match>>
  wins: number
  played: number
  streak: number
  lastDay: number
  stars: number
  recent: Result[]
  skin: Skin['key']
  sound: boolean
  fast: boolean
}
function readProfile(): Profile {
  const fresh: Profile = {
    saves: {},
    wins: 0,
    played: 0,
    streak: 0,
    lastDay: 0,
    stars: 0,
    recent: [],
    skin: 'ivory',
    sound: true,
    fast: false,
  }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || 'null') as Profile | null
    if (!data?.saves || !Array.isArray(data.recent)) return fresh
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
    return { ...fresh, ...data }
  } catch {
    return fresh
  }
}
function localDay() {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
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
export type Panel =
  | ''
  | 'setup'
  | 'rules'
  | 'pause'
  | 'stats'
  | 'lot'
  | 'manage'
  | 'history'
  | 'result'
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
  const day = ref(localDay())
  useIntervalFn(() => {
    day.value = localDay()
  }, 30000)
  const challenge = computed(() => games[day.value % 2]!)
  const earned = ref(false)
  const streak = computed(() => (profile.value.lastDay < day.value - 1 ? 0 : profile.value.streak))
  const visible = useDocumentVisibility()
  const reduced = usePreferredReducedMotion()
  const play = useEffects()
  function effect(kind: Parameters<typeof play>[0] = 'click') {
    if (profile.value.sound) play(kind)
  }
  function selectSkin(skin: Skin) {
    if (profile.value.stars < skin.stars) return
    profile.value.skin = skin.key
    persist()
    effect()
  }
  function toggle(pref: 'sound' | 'fast') {
    profile.value[pref] = !profile.value[pref]
    persist()
    effect()
  }
  const match = shallowRef<Match>()
  const panel = ref<Panel>('')
  const dice = ref<number[]>([])
  const rolling = ref(false)
  const motion = shallowRef<Motion>()
  const busy = ref(false)
  const decider = computed(() => (match.value ? actor(match.value) : 0))
  const mover = computed(() => match.value?.players[decider.value])
  const manual = computed(
    () => !!mover.value && !mover.value.bot && !busy.value && match.value?.phase !== 'done',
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
    earned.value = false
    effect()
    persist()
  }
  function start(mode: Game, quick = true, skill: Skill = 'normal', people = seats(2, 0)) {
    enter(newMatch(mode, quick, skill, people))
  }
  function resume(mode: Game) {
    const m = profile.value.saves[mode]
    if (m) enter(m)
    else start(mode)
  }
  function leave() {
    cancel()
    match.value = undefined
    effect()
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
    const data = profile.value
    delete data.saves[m.mode]
    data.played++
    const won = m.winners.includes(0)
    if (won) data.wins++
    data.recent.unshift({
      game: m.mode,
      won,
      date: new Date().toLocaleDateString('vi-VN'),
      winner: m.winners.map((i) => m.players[i]!.name).join(', '),
    })
    data.recent.length = Math.min(8, data.recent.length)
    day.value = localDay()
    if (m.mode === challenge.value && data.lastDay !== day.value) {
      data.streak = streak.value + 1
      data.lastDay = day.value
      data.stars++
      earned.value = true
    }
    panel.value = 'result'
    effect('win')
  }
  const fast = computed(
    () => profile.value.fast || !!match.value?.players.filter((p) => !p.out).every((p) => p.bot),
  )
  const wait = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms / (fast.value ? 2 : 1)))
  // A roll is atomic. Leaving mid-animation always preserves the previous playable position.
  async function perform(action: Action) {
    const m = match.value
    if (!m || panel.value || busy.value || m.phase === 'done') return
    const next: Match = JSON.parse(JSON.stringify(m))
    if (!apply(next, action)) return
    const thisGame = generation
    busy.value = true
    if (action.type === 'roll') {
      dice.value = next.dice
      rolling.value = true
      effect('roll')
      await wait(reduced.value === 'reduce' ? 100 : 525)
      if (thisGame !== generation) return
      rolling.value = false
      await wait(180)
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
          await wait(horse < 0 ? 101 : 114)
        }
        if (horse < 0 && next.turn !== m.turn) await wait(370)
      }
    }
    if (thisGame !== generation) return
    match.value = next
    motion.value = undefined
    if (next.phase === 'done') finish(next)
    else profile.value.saves[next.mode] = next
    busy.value = false
    persist()
  }
  function act(action: Action) {
    if (manual.value) void perform(action)
  }
  function primary() {
    const m = match.value
    if (!m || !manual.value || panel.value) return
    if (m.phase === 'roll') act({ type: 'roll' })
    else if (m.phase === 'move' && legalMoves(m).length === 1)
      act({ type: 'move', id: legalMoves(m)[0]!.id })
  }
  watch(
    [match, panel, busy, visible, fast],
    ([m, open, animating, visibility, quick], _, cleanup) => {
      if (
        !m ||
        open ||
        animating ||
        visibility === 'hidden' ||
        m.phase === 'done' ||
        !m.players[actor(m)]!.bot
      )
        return
      const timer = setTimeout(() => void perform(choose(m)), quick ? 335 : 670)
      cleanup(() => clearTimeout(timer))
    },
  )
  onUnmounted(cancel)
  return {
    profile,
    day,
    earned,
    streak,
    challenge,
    toggle,
    selectSkin,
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
    resume,
    leave,
    replay,
    act,
    primary,
  }
}
