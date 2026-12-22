export interface City {
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}
export const skies = ['☀️', '🌤️', '☁️', '🌫️', '🌧️', '⛈️', '❄️', '🌙']
export function weatherIcon(code: number, day: number) {
  if (code >= 95) return '⛈️'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄️'
  if (code >= 50) return '🌧️'
  if (code >= 45) return '🌫️'
  if (code === 3) return '☁️'
  if (!day) return '🌙'
  return code === 0 ? '☀️' : '🌤️'
}
async function query(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, referrerPolicy: 'no-referrer', credentials: 'omit' })
  if (!res.ok) throw Error()
  return res.json()
}
export async function searchCity(text: string, signal: AbortSignal): Promise<City[]> {
  const data = await query(
    'https://geocoding-api.open-meteo.com/v1/search?language=vi&count=5&name=' +
      encodeURIComponent(text.trim()),
    signal,
  )
  return Array.isArray(data.results) ? data.results : []
}
export async function weatherAt(
  { latitude, longitude }: Pick<City, 'latitude' | 'longitude'>,
  signal: AbortSignal,
) {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=' +
    latitude.toFixed(2) +
    '&longitude=' +
    longitude.toFixed(2) +
    '&current=temperature_2m,weather_code,is_day'
  const { current } = await query(url, signal)
  if (!Number.isFinite(current?.temperature_2m) || !Number.isFinite(current?.weather_code))
    throw Error()
  return {
    temperature: Math.round(current.temperature_2m),
    icon: weatherIcon(current.weather_code, current.is_day),
  }
}
