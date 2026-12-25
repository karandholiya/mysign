import { describe, expect, it } from 'vitest'
import { mirror } from './mirror'
import { busyHandRight, describeMovement, MOVEMENT_SIZE } from './movement'
import { testImages } from './testImages'
import type { TrackedFrame } from './types'

const change = (images: TrackedFrame[], x: number, y: number, size: number): TrackedFrame[] => {
  const move = <P extends { x: number; y: number }>(points: P[] | null) =>
    points && points.map((point) => ({ ...point, x: point.x * size + x, y: point.y * size + y }))
  return images.map((image) => ({
    ...image,
    leftHand: move(image.leftHand),
    rightHand: move(image.rightHand),
    body: move(image.body),
  }))
}
const sign = [
  ...testImages(0, 500, { right: 0.2 }),
  ...testImages(500, 1000, { right: 0.9, left: 1.2 }),
]
const close = (a: Float32Array, b: Float32Array) => a.every((value, i) => Math.abs(value - b[i]!) < 1e-4)

describe('describeMovement', () => {
  it('always gives the same amount of numbers, without gaps', () => {
    for (const images of [sign, sign.slice(0, 1), [], testImages(0, 400, {})]) {
      const movement = describeMovement(images)
      expect(movement).toHaveLength(MOVEMENT_SIZE)
      expect(movement.every(Number.isFinite)).toBe(true)
    }
  })

  it('does not depend on where the person stands or how far away', () => {
    expect(close(describeMovement(change(sign, 0.1, -0.05, 0.6)), describeMovement(sign))).toBe(true)
  })

  it('does not depend on the number of images per second', () => {
    const half = sign.filter((_, i) => i % 2 === 0 || i === sign.length - 1)
    const [all, fewer] = [describeMovement(sign), describeMovement(half)]
    const difference = all.reduce((sum, value, i) => sum + Math.abs(value - fewer[i]!), 0)
    expect(difference / all.length).toBeLessThan(0.02)
  })

  it('sees whether a hand is high or low', () => {
    const high = describeMovement(testImages(0, 500, { right: 0.1 }))
    const low = describeMovement(testImages(0, 500, { right: 1.1 }))
    expect(close(high, low)).toBe(false)
  })
})

describe('busyHandRight', () => {
  it('leaves a right-handed sign as it is', () => {
    const images = testImages(0, 800, { right: 0.3 })
    expect(busyHandRight(images)).toBe(images)
  })

  it('makes a left-handed sign the same as a right-handed one', () => {
    const right = testImages(0, 800, { right: 0.3 })
    const left = mirror(right)
    expect(left[0]!.rightHand).toBeNull()
    expect(close(describeMovement(busyHandRight(left)), describeMovement(right))).toBe(true)
  })
})
