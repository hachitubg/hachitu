import { afterEach, describe, expect, it, vi } from 'vitest'
import { looks } from '../data/looks'
import { NEUTRAL_COLOR } from './color'
import { render, dispose } from './renderer'
import { gradePixels } from './software'

const original = looks[0]!
afterEach(() => vi.restoreAllMocks())

describe('Studio without WebGL', () => {
  it.each(['missing', 'throwing', 'lost'])(
    'keeps a usable 2D output for a %s context',
    (failure) => {
      const source = document.createElement('canvas')
      source.width = 400
      source.height = 200
      const output = document.createElement('canvas')
      const drawImage = vi.fn()
      const context = {
        getImageData: () => ({ width: 1, height: 1, data: new Uint8ClampedArray(4) }),
        putImageData: vi.fn(),
        canvas: output,
        drawImage,
        save: vi.fn(),
        restore: vi.fn(),
        clearRect: vi.fn(),
        translate: vi.fn(),
        scale: vi.fn(),
      }
      const gpu = vi.fn(() => {
        if (failure === 'throwing') throw Error('GPU blocked')
        if (failure === 'lost')
          return { createProgram: () => null, createTexture: () => null, getExtension: () => null }
        return null
      })
      Object.defineProperty(output, 'getContext', {
        value: (type: string) => (type === '2d' ? context : null),
      })
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
        gpu as typeof source.getContext,
      )
      render(output, source, original, 1, 1, 160, true)
      expect(gpu).not.toHaveBeenCalled()
      drawImage.mockClear()
      context.scale.mockClear()
      const preset = { ...original, id: 'test', exposure: 0.25 }
      for (let i = 0; i < 2; i++)
        render(output, source, preset, 1, 1, 160, true, { x: 1, y: 0, zoom: 1 })
      expect(gpu).toHaveBeenCalledTimes(1)
      expect(drawImage).toHaveBeenCalledTimes(2)
      expect(drawImage).toHaveBeenCalledWith(source, 0, 0, 200, 200, 0, 0, 160, 160)
      expect(context.scale).toHaveBeenCalledWith(-1, 1)
      dispose(output)
      render(output, source, preset, 1, 2, 400)
      expect(gpu).toHaveBeenCalledTimes(2)
      expect(drawImage).toHaveBeenLastCalledWith(source, 0, 0, 400, 200, 0, 0, 400, 200)
    },
  )

  it('reads controls once per frame rather than once per pixel', () => {
    const read = vi.fn(() => 0)
    const settings = {
      ...NEUTRAL_COLOR,
      get warmth() {
        return read()
      },
    }
    gradePixels(
      { width: 100, height: 100, data: new Uint8ClampedArray(40000) },
      original,
      1,
      settings,
    )
    expect(read).toHaveBeenCalledTimes(1)
  })
  it('blends a look before manual exposure and preserves source alpha', () => {
    const image = { width: 1, height: 1, data: Uint8ClampedArray.of(32, 64, 80, 99) }
    gradePixels(image, { ...original, id: 'test', exposure: 1 }, 0.5, {
      ...NEUTRAL_COLOR,
      exposure: 1,
    })
    expect([...image.data]).toEqual([96, 192, 240, 99])
  })
  it('interpolates inside a LUT and handles the final cell without reading past it', () => {
    const cube = new Uint8ClampedArray(32)
    for (let i = 0; i < 8; i++)
      cube.set([i & 4 ? 255 : 0, i & 1 ? 255 : 0, i & 2 ? 255 : 0, 255], i * 4)
    const image = {
      width: 2,
      height: 1,
      data: Uint8ClampedArray.of(120, 10, 40, 140, 255, 255, 255, 255),
    }
    gradePixels(image, original, 1, NEUTRAL_COLOR, cube, 2)
    expect([...image.data]).toEqual([40, 120, 10, 140, 255, 255, 255, 255])
  })
  it('preserves transparency when removing a background and fills a solid replacement', () => {
    const image = {
      width: 2,
      height: 1,
      data: Uint8ClampedArray.of(10, 50, 60, 255, 255, 20, 35, 128),
    }
    const mask = Uint8ClampedArray.of(0, 0, 0, 255, 255, 0, 0, 255)
    const bg = { color: null, mask: document.createElement('canvas') }
    gradePixels(image, original, 1, NEUTRAL_COLOR, undefined, 0, mask, bg)
    expect([...image.data]).toEqual([10, 50, 60, 0, 255, 20, 35, 128])
    gradePixels(image, original, 1, NEUTRAL_COLOR, undefined, 0, mask, { ...bg, color: '#001122' })
    expect([...image.data]).toEqual([0, 17, 34, 255, 128, 19, 35, 255])
  })
})
