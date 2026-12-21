// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { unzipSync } from 'fflate'
import { outputName, photoArchive } from './batch'

describe('Batch export', () => {
  it('keeps Vietnamese filenames and removes path components', () => {
    expect(outputName(0, '../Ảnh Tết.jpg', 'image/png')).toBe('001-___Ảnh Tết.png')
  })
  it('keeps repeated filenames distinct and preserves the encoded bytes', async () => {
    const zip = photoArchive()
    const bytes = Uint8Array.of(0, 129, 255)
    await zip.add(0, 'Tú.png', new Blob([bytes], { type: 'image/png' }))
    await zip.add(1, 'Tú.png', new Blob([bytes], { type: 'image/png' }))
    const output = unzipSync(new Uint8Array(await zip.finish().arrayBuffer()))
    expect(Object.keys(output)).toEqual(['001-Tú.png', '002-Tú.png'])
    expect(output['002-Tú.png']).toEqual(bytes)
  })
})
