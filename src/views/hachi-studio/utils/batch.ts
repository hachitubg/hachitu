import { Zip, ZipPassThrough } from 'fflate'
export interface BatchOptions {
  crop: boolean
  text: boolean
  effects: boolean
  includeMaster: boolean
}

export function outputName(index: number, name: string, type: string) {
  const base =
    name
      .replace(/\.[^.]*$/, '')
      .replace(/[^\p{L}\p{N}\p{M} _-]/gu, '_')
      .trim()
      .slice(0, 90) || 'Anh'
  return String(index + 1).padStart(3, '0') + '-' + base + (type === 'image/png' ? '.png' : '.jpg')
}

// JPEG and PNG are already compressed. Append one encoded image at a time.
export function photoArchive() {
  const parts: Blob[] = []
  let failure: Error | undefined
  const zip = new Zip((err, data) => {
    if (err) failure = err
    else parts.push(new Blob([new Uint8Array(data)]))
  })
  return {
    async add(index: number, name: string, blob: Blob) {
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const entry = new ZipPassThrough(outputName(index, name, blob.type))
      zip.add(entry)
      entry.push(bytes, true)
      if (failure) throw failure
    },
    finish() {
      zip.end()
      if (failure) throw failure
      return new Blob(parts, { type: 'application/zip' })
    },
  }
}
