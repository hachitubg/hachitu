import { effectScope } from 'vue'
import { afterEach, expect, it } from 'vitest'
import { FORMAT_LABELS, type TournamentFormat } from '../types'
import { readTournament, sharePayload } from './useShare'
import { useTournament } from './useTournament'

function fixture(format: TournamentFormat, count = 10) {
  const scope = effectScope()
  const api = scope.run(() => useTournament())!
  api.createTournament('Giải của Tú', 'Bi-a', format)
  const t = api.tournaments.value[0]!
  for (let i = 0; i < count; i++) {
    const name = 'Đội ' + (i + 1)
    if (format === 'mosconi-cup') api.addMosconiParticipant(t.id, i % 2 ? 'A' : 'B', name)
    else api.addParticipant(t.id, name)
  }
  expect(api.startTournament(t.id, false).ok).toBe(true)
  scope.stop()
  return t
}

afterEach(() => localStorage.clear())

it.each(Object.keys(FORMAT_LABELS) as TournamentFormat[])(
  'opens a shared %s link and the plain code',
  (format) => {
    const original = fixture(format)
    const link = sharePayload(original)
    expect(link.isUrl).toBe(true)
    expect(readTournament(link.text)).toEqual(original)
    expect(readTournament(new URL(link.text).hash.slice(7))).toEqual(original)
  },
)

it('round trips a 32-team tournament beyond the URL limit, preserving all matches', () => {
  const original = fixture('round-robin', 32)
  const { text, isUrl } = sharePayload(original)
  expect(isUrl).toBe(false)
  expect(text.startsWith('gz:')).toBe(true)
  expect(readTournament('  ' + text + '\n')?.matches).toHaveLength(496)
  expect(readTournament(text)).toEqual(original)
  expect(readTournament(text.slice(0, -4))).toBeNull()
})

it('accepts both legacy encodings and rejects incomplete data', () => {
  const original = fixture('single-elimination', 4)
  const raw = (value: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(value))))
  expect(readTournament('raw:' + raw(original))).toEqual(original)
  expect(readTournament('#share=' + raw(original))).toEqual(original)
  expect(readTournament(raw({ ...original, matches: [null] }))).toBeNull()
  expect(readTournament('gz:sai')).toBeNull()
  expect(readTournament('')).toBeNull()
})
