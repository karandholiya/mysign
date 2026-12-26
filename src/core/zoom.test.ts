import { describe, expect, it } from 'vitest'
import type { BodyPoint } from './types'
import { toWholePicture, WHOLE, zoomOn } from './zoom'

const ASPECT = 4 / 3

/** Somebody whose shoulders are this wide, as a share of the picture's width. */
function person(shoulders: number, x = 0.5, noseY = 0.4): BodyPoint[] {
  const point = (x: number, y: number) => ({ x, y, z: 0, visibility: 1 })
  const body = Array.from({ length: 33 }, () => point(x, noseY))
  const below = noseY + shoulders * 0.8 * ASPECT
  body[11] = point(x + shoulders / 2, below)
  body[12] = point(x - shoulders / 2, below)
  return body
}

describe('zoomOn', () => {
  it('shows the whole picture when the person is near, or when nobody is there', () => {
    expect(zoomOn(person(0.3), ASPECT, WHOLE, false)).toBe(WHOLE)
    expect(zoomOn(null, ASPECT, WHOLE, false)).toBe(WHOLE)
  })

  it('cuts out somebody far away, at the distance that works best', () => {
    const area = zoomOn(person(0.1), ASPECT, WHOLE, false)
    expect(0.1 / area.width).toBeCloseTo(1 / 3.8)
    expect(area.x + area.width / 2).toBeCloseTo(0.5)
    expect(area.width * ASPECT).toBeCloseTo(area.height)
    expect(area.y).toBeLessThan(0.4)
  })

  it('still sees a hand that hangs next to the hip', () => {
    const [shoulders, noseY] = [0.15, 0.25]
    const area = zoomOn(person(shoulders, 0.5, noseY), ASPECT, WHOLE, false)
    const hip = noseY + 2.8 * shoulders * ASPECT
    expect(area.y + area.height).toBeGreaterThan(hip)
  })

  it('stays inside the picture', () => {
    for (const [x, y] of [[0.05, 0.02], [0.97, 0.95]] as const) {
      const area = zoomOn(person(0.15, x, y), ASPECT, WHOLE, false)
      expect(area.x).toBeGreaterThanOrEqual(0)
      expect(area.y).toBeGreaterThanOrEqual(0)
      expect(area.x + area.width).toBeLessThanOrEqual(1.0001)
      expect(area.y + area.height).toBeLessThanOrEqual(1.0001)
    }
  })

  it('works in an upright phone picture too', () => {
    const area = zoomOn(person(0.2), 3 / 4, WHOLE, false)
    expect(area.width).toBeLessThan(1)
    expect(area.height).toBeLessThan(1)
  })

  it('keeps still while the person moves only a little, and more so while signing', () => {
    const area = zoomOn(person(0.15), ASPECT, WHOLE, false)
    expect(zoomOn(person(0.155, 0.52), ASPECT, area, false)).toBe(area)
    expect(zoomOn(person(0.15, 0.6), ASPECT, area, true)).toBe(area)
    expect(zoomOn(person(0.15, 0.6), ASPECT, area, false)).not.toBe(area)
    expect(zoomOn(person(0.15, 0.8), ASPECT, area, true)).not.toBe(area)
  })

  it('does not switch on and off when somebody sits at the limit', () => {
    expect(zoomOn(person(0.255), ASPECT, WHOLE, false)).toBe(WHOLE)
    const area = zoomOn(person(0.23), ASPECT, WHOLE, false)
    expect(area).not.toBe(WHOLE)
    expect(zoomOn(person(0.255), ASPECT, area, false)).not.toBe(WHOLE)
    expect(zoomOn(person(0.28), ASPECT, area, false)).toBe(WHOLE)
  })
})

describe('toWholePicture', () => {
  it('puts points back where they are in the whole picture', () => {
    const area = { x: 0.5, y: 0.2, width: 0.4, height: 0.5 }
    const [point] = toWholePicture([{ x: 0.5, y: 1, z: -0.1 }], area)
    expect(point!.x).toBeCloseTo(0.7)
    expect(point!.y).toBeCloseTo(0.7)
    expect(point!.z).toBeCloseTo(-0.04)
  })
})
