import { describe, expect, it } from 'vitest'
import { isHandInFrame } from './isHandInFrame'
import type { Point } from './types'

const handAt = (x: number, y: number): Point[] =>
  Array.from({ length: 21 }, () => ({ x, y, z: 0 }))

// Remove `.skip` once you have written isHandInFrame.
describe.skip('isHandInFrame', () => {
  it('accepts a hand in the middle', () => {
    expect(isHandInFrame(handAt(0.5, 0.5))).toBe(true)
  })

  it.each([
    ['left', -0.1, 0.5],
    ['right', 1.1, 0.5],
    ['top', 0.5, -0.1],
    ['bottom', 0.5, 1.1],
  ])('refuses a hand past the %s edge', (_edge, x, y) => {
    expect(isHandInFrame(handAt(x, y))).toBe(false)
  })

  it('refuses a hand when only one fingertip leaves', () => {
    const hand = handAt(0.5, 0.5)
    hand[8] = { x: 0.5, y: -0.05, z: 0 }
    expect(isHandInFrame(hand)).toBe(false)
  })

  it('respects the margin', () => {
    expect(isHandInFrame(handAt(0.05, 0.5), 0.02)).toBe(true)
    expect(isHandInFrame(handAt(0.05, 0.5), 0.1)).toBe(false)
  })
})
