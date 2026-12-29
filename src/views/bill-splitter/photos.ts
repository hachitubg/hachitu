// Crop only avatars. Payment QR images need the full frame, including the quiet zone.
export async function preparePhoto(file: File, kind: 'avatar' | 'qr') {
  const src = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = src
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height) throw new Error('Empty image')
    const square = Math.min(width, height)
    const w = kind === 'avatar' ? square : width
    const h = kind === 'avatar' ? square : height
    const scale = Math.min(1, (kind === 'avatar' ? 160 : 1024) / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h, 0, 0, canvas.width, canvas.height)
    const result =
      kind === 'avatar' ? canvas.toDataURL('image/jpeg', 0.84) : canvas.toDataURL('image/png')
    if (!result.startsWith('data:image/')) throw new Error('Invalid image')
    return result
  } finally {
    URL.revokeObjectURL(src)
  }
}
