<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Match, Tournament } from '../types'
import { getRoundName } from '../composables/useBracket'
import MatchCard from './MatchCard.vue'

const props = defineProps<{
  tournament: Tournament
  matches: Match[]
  editable: boolean
  bracketLabel?: string
}>()

const emit = defineEmits<{
  submitResult: [matchId: string, scoreA: number, scoreB: number]
}>()

const totalRounds = computed(() => {
  if (props.matches.length === 0) return 0
  return Math.max(...props.matches.map((m) => m.roundIndex)) + 1
})

const rounds = computed(() => {
  const result: { name: string; matches: Match[] }[] = []
  for (let r = 0; r < totalRounds.value; r++) {
    const roundMatches = props.matches
      .filter((m) => m.roundIndex === r)
      .sort((a, b) => a.matchIndex - b.matchIndex)
    const bracket = roundMatches[0]?.bracket
    result.push({
      name: getRoundName(r, totalRounds.value, bracket),
      matches: roundMatches,
    })
  }
  return result
})

const nextMatch = computed(() =>
  rounds.value
    .flatMap((r) => r.matches)
    .find((m) => !m.isBye && m.status === 'pending' && m.participantA && m.participantB),
)
const current = ref(0)
watch(
  () => nextMatch.value?.roundIndex,
  (r) => {
    current.value = r ?? Math.max(0, totalRounds.value - 1)
  },
  { immediate: true },
)
function getName(id: string | null): string {
  if (!id) return 'Chờ kết quả'
  return props.tournament.participants.find((p) => p.id === id)?.name ?? 'Chờ kết quả'
}
</script>

<template>
  <div class="bracket-view">
    <p
      v-if="bracketLabel"
      class="mb-3 font-display text-sm font-semibold tracking-widest text-accent-amber"
    >
      {{ bracketLabel }}
    </p>
    <nav v-if="rounds.length > 1" class="round-tabs" aria-label="Vòng đấu">
      <button v-for="(r, i) in rounds" :key="i" :aria-pressed="i === current" @click="current = i">
        {{ r.name
        }}<span v-if="nextMatch?.roundIndex === i" aria-label="Vòng đang diễn ra"> •</span>
      </button>
    </nav>
    <div class="tournament-tree flex gap-6 overflow-x-auto pb-4">
      <div
        v-for="(round, ri) in rounds"
        :key="ri"
        class="tree-round flex min-w-[224px] flex-col gap-3"
        :class="{ active: current === ri, hasPrevious: ri > 0 }"
      >
        <div
          class="border-b border-border-default pb-2 text-center text-xs font-semibold text-text-dim"
        >
          {{ round.name }}
        </div>
        <div class="flex flex-1 flex-col">
          <div
            class="slot"
            v-for="m in round.matches"
            :key="m.id"
            :class="{
              branch: round.matches.length === 2 * (rounds[ri + 1]?.matches.length ?? 0),
              straight: round.matches.length === rounds[ri + 1]?.matches.length,
            }"
          >
            <MatchCard
              :upcoming="m.id === nextMatch?.id"
              :match="m"
              :name-a="getName(m.participantA)"
              :name-b="getName(m.participantB)"
              :editable="editable"
              :allow-draw="false"
              @submit="(id, a, b) => emit('submitResult', id, a, b)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.bracket-view {
  container: bracket / inline-size;
  min-width: 0;
}
.round-tabs {
  display: none;
}
.slot {
  display: grid;
  align-items: center;
  position: relative;
  flex: 1;
  min-width: 0;
  padding: 6px 1px;
}
.tree-round {
  flex: 1 0 224px;
}
@container bracket (min-width: 696px) {
  .slot.branch:after,
  .slot.straight:after,
  .hasPrevious .slot:before {
    content: '';
    position: absolute;
    right: -12px;
    width: 13px;
    border-top: 2px solid #b2a1d7;
    pointer-events: none;
  }
  .slot.branch:after {
    top: 50%;
    height: calc(50% + 1px);
    border-right: 2px solid #b2a1d7;
  }
  .slot.branch:nth-child(even):after {
    top: 0;
    border-top: none;
    border-bottom: 2px solid #b2a1d7;
  }
  .hasPrevious .slot:before {
    right: auto;
    left: -12px;
  }
}
@container bracket (max-width: 695.99px) {
  .round-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    background: #ece7fa;
    padding: 4px;
    border-radius: 14px;
    margin-bottom: 10px;
  }
  .round-tabs button {
    flex: auto;
    font-weight: 650;
    min-height: 40px;
    font-size: 13px;
    color: #54486c;
    padding: 5px;
  }
  .round-tabs [aria-pressed='true'] {
    background: white;
    color: #6032ad;
    box-shadow: 0 1px 4px #28164a18;
  }
  .tree-round:not(.active) {
    display: none;
  }
  .round-tabs + .tournament-tree .tree-round > div:first-child {
    display: none;
  }
  .tournament-tree {
    overflow: visible;
  }
}
</style>
