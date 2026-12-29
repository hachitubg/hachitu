import { gzipSync, gunzipSync, strToU8, strFromU8 } from 'fflate'
import { ref } from 'vue'
import { FORMAT_LABELS, type Match, type Tournament } from '../types'

function bytesToBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4 || 4)) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

// Keep encoding synchronous so mobile browsers still see the clipboard write as
// part of the tap. All previously issued gz:, raw: and plain base64 links work.
const MAX_BYTES = 5 * 1024 * 1024

export function sharePayload(tournament: Tournament) {
  const json = strToU8(JSON.stringify(tournament))
  if (json.length > MAX_BYTES) throw new Error('Giải đấu quá lớn để chia sẻ.')
  const code = 'gz:' + bytesToBase64Url(gzipSync(json))
  const url = window.location.origin + window.location.pathname + '#share=' + code
  return url.length <= 8000 ? { text: url, isUrl: true } : { text: code, isUrl: false }
}

function validMatches(matches: Match[]) {
  return (
    Array.isArray(matches) &&
    matches.every(
      (m) =>
        m &&
        typeof m.id === 'string' &&
        Number.isSafeInteger(m.roundIndex) &&
        m.roundIndex >= 0 &&
        m.roundIndex < matches.length &&
        Number.isSafeInteger(m.matchIndex) &&
        ['pending', 'done'].includes(m.status) &&
        [m.scoreA, m.scoreB].every((score) => score === null || Number.isFinite(score)) &&
        [m.participantA, m.participantB, m.winner].every(
          (id) => id === null || typeof id === 'string',
        ),
    )
  )
}

export function readTournament(value: string): Tournament | null {
  try {
    const input = value.trim()
    const start = input.indexOf('#share=')
    const code = (start === -1 ? input : input.slice(start + 7)).replace(/\s/g, '')
    if (!code || code.length > Math.ceil(MAX_BYTES / 3) * 4 + 32) return null
    const bytes = base64UrlToBytes(code.replace(/^(gz|raw):/, ''))
    let json = bytes
    if (code.startsWith('gz:')) {
      const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
        bytes.length - 4,
        true,
      )
      if (length > MAX_BYTES || !length) return null
      json = gunzipSync(bytes, { out: new Uint8Array(length + 1) })
      if (json.length !== length) return null
    }
    const tournament = JSON.parse(strFromU8(json)) as Tournament
    if (
      !tournament ||
      typeof tournament.id !== 'string' ||
      !tournament.id ||
      typeof tournament.name !== 'string' ||
      typeof tournament.sport !== 'string' ||
      !Object.prototype.hasOwnProperty.call(FORMAT_LABELS, tournament.format) ||
      !['setup', 'in-progress', 'finished'].includes(tournament.status) ||
      !Array.isArray(tournament.participants) ||
      !tournament.participants.every(
        (p) => p && typeof p.name === 'string' && typeof p.id === 'string',
      ) ||
      !validMatches(tournament.matches) ||
      !Array.isArray(tournament.groups) ||
      !tournament.groups.every(
        (group) =>
          group &&
          validMatches(group.matches) &&
          Array.isArray(group.participantIds) &&
          Array.isArray(group.standings) &&
          group.standings.every((row) => row && typeof row.participantId === 'string'),
      ) ||
      (tournament.knockoutStage && !validMatches(tournament.knockoutStage.matches)) ||
      (tournament.format === 'mosconi-cup' &&
        (!Array.isArray(tournament.mosconiTeams) ||
          !tournament.mosconiTeams.every(
            (team) => team && ['A', 'B'].includes(team.id) && typeof team.name === 'string',
          )))
    )
      return null
    return tournament
  } catch {
    return null
  }
}

export function useShare() {
  const exporting = ref(false)

  async function exportImage(el: HTMLElement, tournamentName: string): Promise<void> {
    if (exporting.value) return
    exporting.value = true
    const copy = el.cloneNode(true) as HTMLElement
    copy.setAttribute('aria-hidden', 'true')
    copy.querySelectorAll('button').forEach((b) => b.remove())
    const title = document.createElement('h1')
    title.textContent = tournamentName
    Object.assign(title.style, {
      fontSize: '24px',
      fontWeight: '700',
      color: '#402670',
      marginBottom: '20px',
      overflowWrap: 'anywhere',
    })
    copy.prepend(title)
    const maxRounds = Math.max(
      0,
      ...Array.from(copy.querySelectorAll('.tournament-tree'), (t) => t.children.length),
    )
    Object.assign(copy.style, {
      position: 'fixed',
      left: '-99999px',
      top: '0',
      padding: '18px',
      width: Math.max(el.clientWidth, maxRounds * 248 + 40, 800) + 'px',
    })
    el.parentElement?.appendChild(copy)
    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(copy, {
        backgroundColor: '#f9f7ff',
        style: { position: 'static', left: 'auto' },
        pixelRatio: 2,
      })
      const link = document.createElement('a')
      link.download = `${tournamentName.replace(/\s+/g, '-').toLowerCase()}.png`
      link.href = dataUrl
      link.click()
    } finally {
      copy.remove()
      exporting.value = false
    }
  }

  return { exporting, exportImage }
}
