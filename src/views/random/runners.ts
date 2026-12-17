export const species = [
  'Cún CT',
  'Cáo',
  'Thỏ',
  'Rùa',
  'Hổ',
  'Gấu trúc',
  'Heo',
  'Ngựa',
  'Voi',
  'Mèo',
  'Cừu',
  'Sóc',
  'Khủng long',
  'Sư tử',
]
export const sheets = ['/random/runners.webp', '/random/safari.webp', '/random/meadow.webp']
export function sprite(id: number) {
  const sheet = id < 4 ? 0 : id < 9 ? 1 : 2
  const row = id - [0, 4, 9][sheet]!
  const cell = sheet ? 160 : 192
  // Keep clear of the adjacent rows on the hand-drawn sheets.
  const top = sheet === 2 ? [0, 158, 316, 468, 625][row]! : row * cell
  return { sheet, row, cell, top }
}
export function portrait(id: number) {
  const { sheet, top, cell } = sprite(id)
  const rows = sheet ? 5 : 4
  return {
    backgroundImage: 'url(' + sheets[sheet] + ')',
    backgroundSize: '400% ' + rows * 100 + '%',
    backgroundPosition: '0 ' + (top / (cell * (rows - 1))) * 100 + '%',
  }
}
