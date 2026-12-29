import { describe, it, expect } from 'vitest'
import { arrange } from './schedule'
describe('timeline gestures', () => {
  const visits = () => [
    { id: 'a', day: 1, time: '09:00' },
    { id: 'b', day: 1, time: '11:00' },
    { id: 'c', day: 1, time: '15:00' },
    { id: 'd', day: 2, time: '09:00' },
  ]
  it('moves the visit and keeps every time slot', () => {
    const list = visits()
    arrange(list, 'c', 'a')
    expect(list.map((v) => v.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(list.map((v) => v.time)).toEqual(visits().map((v) => v.time))
    arrange(list, 'c', 'b')
    expect(list).toEqual(visits())
  })
  it('moves across days without changing time or duplicating visits', () => {
    const list = visits()
    arrange(list, 'b', 2)
    expect(list.map((v) => v.id)).toEqual(['a', 'c', 'd', 'b'])
    expect(list[list.length - 1]).toEqual({ id: 'b', day: 2, time: '11:00' })
  })
  it('ignores missing visits and targets', () => {
    const list = visits()
    arrange(list, 'missing', 'b')
    arrange(list, 'a', 'missing')
    expect(list).toEqual(visits())
  })
})
