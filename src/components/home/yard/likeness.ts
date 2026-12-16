// Local landmarks in the 1536px atlas for typing, blinking, drinking and waving.
const cheeks = [
  [195, 137],
  [558, 137],
  [929, 132],
  [1289, 132],
] as const
const eyes = [
  [276, 803],
  [644, 815],
  [1025, 824],
] as const
const costumes = new WeakMap<HTMLImageElement, HTMLCanvasElement>()

// Share one palette and the same facial details between the yard and the profile.
export function likeness(img: HTMLImageElement) {
  const cached = costumes.get(img)
  if (cached) return cached
  const atlas = document.createElement('canvas')
  atlas.width = img.width
  atlas.height = img.height
  const c = atlas.getContext('2d')
  if (!c) return img
  c.drawImage(img, 0, 0)
  // Shorter textured crop, keeping the fringe aligned with the glasses.
  c.clearRect(0, 0, atlas.width, 87)
  c.imageSmoothingEnabled = false
  c.drawImage(img, 0, 0, atlas.width, 87, 0, 24, atlas.width, 63)
  function recolor(top: number, height: number, fur: boolean) {
    const pixels = c!.getImageData(0, top, atlas.width, height)
    const d = pixels.data
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i]!,
        g = d[i + 1]!,
        b = d[i + 2]!
      if (!fur && top + Math.floor(i / 4 / atlas.width) < 138 && b > r + 35 && g > r + 35) {
        d[i] = g * 0.49
        d[i + 1] = g * 0.33
        d[i + 2] = b * 0.28
        continue
      }
      if (r < 95 || r <= g || g < b || d[i + 3]! < 110) continue
      if (fur) {
        // Cream curls, with lighter apricot ears. Preserve the pink collar and blue bell.
        d[i] = r + 10
        d[i + 1] = g + (r - g) * 0.61
        d[i + 2] = b + (r - b) * 0.51
      } else if (g > 80 && b > 55) {
        d[i] = r * 0.84
        d[i + 1] = g * 0.71
        d[i + 2] = b * 0.63
      }
    }
    c!.putImageData(pixels, 0, top)
  }
  recolor(77, 164, false)
  recolor(744, 209, true)
  for (const [x, y] of cheeks) {
    c.fillStyle = '#572836'
    c.fillRect(x - 3, y - 2, 7, 6)
    c.fillStyle = '#351c24'
    c.fillRect(x - 2, y - 3, 5, 8)
  }
  // CT's dark eyes catch the light while running.
  for (const [x, y] of eyes) {
    c.fillStyle = '#352127'
    c.fillRect(x - 7, y - 6, 14, 13)
    c.fillStyle = '#150e18'
    c.fillRect(x - 5, y - 8, 10, 17)
    c.fillStyle = '#fff9e9'
    c.fillRect(x - 4, y - 5, 5, 5)
  }
  // Gold watch at the cuff of the two typing poses.
  for (const x of [183, 556]) {
    c.fillStyle = '#7c4325'
    c.fillRect(x - 3, 211, 10, 16)
    c.fillStyle = '#efae40'
    c.fillRect(x - 2, 212, 8, 13)
    c.fillStyle = '#fff1aa'
    c.fillRect(x, 213, 5, 5)
  }
  costumes.set(img, atlas)
  return atlas
}
