import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchCity, weatherAt, weatherIcon } from './weather'

describe('weather stickers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('distinguishes daytime, night and precipitation', () => {
    expect(weatherIcon(0, 1)).toBe('☀️')
    expect(weatherIcon(0, 0)).toBe('🌙')
    expect(weatherIcon(63, 0)).toBe('🌧️')
    expect(weatherIcon(86, 1)).toBe('❄️')
    expect(weatherIcon(95, 1)).toBe('⛈️')
  })

  it('escapes city names and only sends rounded coordinates for current weather', async () => {
    const city = { name: 'Hà Nội', latitude: 21.02851, longitude: 105.85443 }
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [city] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ current: { temperature_2m: 23.6, weather_code: 3, is_day: 1 } }),
      })
    vi.stubGlobal('fetch', fetch)
    const signal = new AbortController().signal
    expect(await searchCity(' Hà Nội & ', signal)).toEqual([city])
    expect(new URL(fetch.mock.calls[0]![0]).searchParams.get('name')).toBe('Hà Nội &')
    expect(await weatherAt(city, signal)).toEqual({ temperature: 24, icon: '☁️' })
    const [url, opts] = fetch.mock.calls[1]!
    expect(new URL(url).searchParams.get('latitude')).toBe('21.03')
    expect(new URL(url).searchParams.get('longitude')).toBe('105.85')
    expect(opts).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', signal })
  })

  it('rejects missing temperatures rather than inserting an invalid sticker', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ current: { temperature_2m: null, weather_code: 0 } }),
      }),
    )
    await expect(
      weatherAt({ latitude: 0, longitude: 0 }, new AbortController().signal),
    ).rejects.toThrow(Error)
  })
})
