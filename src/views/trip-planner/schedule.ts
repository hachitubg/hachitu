type Slot = { id: string; day: number; time: string }
// Keep the time slots fixed while moving visits within a day.
export function arrange<T extends Slot>(items: T[], id: string, target: string | number) {
  const source = items.find((a) => a.id === id)
  if (!source) return
  if (typeof target === 'number') {
    source.day = target
  } else {
    const day = items.filter((a) => a.day === source.day)
    const to = day.findIndex((a) => a.id === target)
    if (to < 0 || target === id) return
    const times = day.map((a) => a.time)
    day.splice(day.indexOf(source), 1)
    day.splice(to, 0, source)
    day.forEach((a, i) => {
      a.time = times[i]!
    })
    items.splice(0, items.length, ...items.filter((a) => a.day !== source.day), ...day)
  }
  items.sort((a, b) => a.day - b.day || a.time.localeCompare(b.time))
}
export async function coverPhoto(file: File) {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 840
    canvas.height = 320
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error()
    const scale = Math.max(canvas.width / img.width, canvas.height / img.height)
    ctx.drawImage(
      img,
      (canvas.width - img.width * scale) / 2,
      (canvas.height - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    )
    return canvas.toDataURL('image/jpeg', 0.78)
  } finally {
    URL.revokeObjectURL(src)
  }
}
