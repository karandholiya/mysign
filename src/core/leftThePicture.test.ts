import { describe, expect, it } from 'vitest'
import { leftThePicture } from './leftThePicture'
import type { Point, TrackedFrame } from './types'

const handAt = (x: number, y: number): Point[] => Array.from({ length: 21 }, () => ({ x, y, z: 0 }))
const image = (leftHand: Point[] | null, rightHand: Point[] | null = null): TrackedFrame => ({
  time: 0,
  aspect: 4 / 3,
  body: null,
  leftHand,
  rightHand,
  face: null,
})
const inside = handAt(0.5, 0.5)
/** Ten images, and in some of them the hand is somewhere else. */
const sign = (elsewhere: Point[], howOften: number) =>
  Array.from({ length: 10 }, (_, i) => image(i < howOften ? elsewhere : inside))

describe('leftThePicture', () => {
  it.each([
    ['left', handAt(-0.1, 0.5)],
    ['right', handAt(1.1, 0.5)],
    ['upper', handAt(0.5, -0.1)],
  ])('notices a hand past the %s edge', (_edge, outside) => {
    expect(leftThePicture(sign(outside, 5))).toBe(true)
  })

  it('does not mind a short moment', () => {
    expect(leftThePicture(sign(handAt(1.1, 0.5), 2))).toBe(false)
  })

  it('does not mind the lower edge, where hands come from', () => {
    expect(leftThePicture(sign(handAt(0.5, 1.2), 10))).toBe(false)
  })

  it('looks at both hands, and at a single fingertip', () => {
    const almost = [...inside.slice(1), { x: 0.5, y: -0.05, z: 0 }]
    expect(leftThePicture(Array(10).fill(image(inside, almost)))).toBe(true)
  })

  it('says no when there were no hands at all', () => {
    expect(leftThePicture([])).toBe(false)
    expect(leftThePicture([image(null)])).toBe(false)
  })
})
