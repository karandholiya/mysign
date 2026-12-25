import { describe, expect, it } from 'vitest'
import { assignHands, type DetectedHand } from './assignHands'
import type { BodyPoint } from './types'

/** A hand with the wrist at this place and the fingers `size` above it. */
const hand = (
  x: number,
  y: number,
  label: 'Left' | 'Right',
  score = 0.9,
  size = 0.15,
): DetectedHand => ({
  points: Array.from({ length: 21 }, (_, i) => ({ x, y: y - (size * i) / 20, z: 0 })),
  label,
  score,
})

/** In an unmirrored image, the signer's left wrist is on the image's right side. */
function body(left: [number, number], right: [number, number], visibility = 0.9): BodyPoint[] {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility }))
  const put = (index: number, [x, y]: [number, number]) => {
    points[index] = { x, y, z: 0, visibility }
  }
  put(0, [0.5, 0.4]) // nose
  put(11, [0.65, 0.7]) // shoulders
  put(12, [0.35, 0.7])
  put(15, left)
  put(16, right)
  return points
}
const nothing = { leftHand: null, rightHand: null }

describe('assignHands', () => {
  it('returns nothing when no hand is seen', () => {
    expect(assignHands([], null, 1.33)).toEqual(nothing)
  })

  it('uses the body wrists to correct swapped labels', () => {
    const onRight = hand(0.8, 0.5, 'Right')
    const onLeft = hand(0.2, 0.5, 'Left')
    const result = assignHands([onRight, onLeft], body([0.8, 0.5], [0.2, 0.5]), 1.33)
    expect(result.leftHand).toBe(onRight.points)
    expect(result.rightHand).toBe(onLeft.points)
  })

  it('corrects a single hand too, also when the other arm is out of the picture', () => {
    const only = hand(0.8, 0.5, 'Right')
    for (const visibility of [0.9, 0.1]) {
      const result = assignHands([only], body([0.8, 0.5], [0.3, 1.2], visibility), 1.33)
      expect(result).toEqual({ leftHand: only.points, rightHand: null })
    }
  })

  it('keeps the hand model labels when the wrists are too close to tell apart', () => {
    const a = hand(0.5, 0.8, 'Right')
    const b = hand(0.51, 0.8, 'Left', 0.8)
    const result = assignHands([a, b], body([0.5, 0.8], [0.51, 0.8]), 1.33)
    expect(result.rightHand).toBe(a.points)
    expect(result.leftHand).toBe(b.points)
  })

  it('ignores the wrists when they are nowhere near the hand', () => {
    const only = hand(0.8, 0.5, 'Right')
    const result = assignHands([only], body([0.7, 1.2], [0.3, 1.2]), 1.33)
    expect(result.rightHand).toBe(only.points)
  })

  it('never loses a hand when both get the same label', () => {
    const sure = hand(0.3, 0.5, 'Left', 0.95)
    const unsure = hand(0.7, 0.5, 'Left', 0.6)
    const result = assignHands([unsure, sure], null, 1.33)
    expect(result.leftHand).toBe(sure.points)
    expect(result.rightHand).toBe(unsure.points)
  })

  describe('a face taken for a hand', () => {
    const face = hand(0.48, 0.53, 'Right', 0.95)
    const armsDown = body([0.7, 1.2], [0.3, 1.2])

    it('is left out', () => {
      expect(assignHands([face], armsDown, 1.33)).toEqual(nothing)
    })

    it('does not take the place of the real hand', () => {
      const real = hand(0.3, 0.8, 'Left', 0.7)
      const result = assignHands([face, real], body([0.7, 1.2], [0.3, 0.8]), 1.33)
      expect(result).toEqual({ leftHand: null, rightHand: real.points })
    })

    it('is not mixed up with a real hand at the face', () => {
      // The arm is there too...
      expect(assignHands([face], body([0.7, 1.2], [0.48, 0.55]), 1.33).rightHand).toBe(face.points)
      // ...or the wrist sticks out, even if the body model has lost the arm.
      const touching = hand(0.45, 0.72, 'Right', 0.9, 0.3)
      expect(assignHands([touching], armsDown, 1.33).rightHand).toBe(touching.points)
    })

    it('is not mixed up with a hand in front of the face, when the body model is not exact', () => {
      const armNearby = body([0.7, 1.2], [0.33, 0.6])
      expect(assignHands([face], armNearby, 1.33).rightHand).toBe(face.points)
      // But when the raised arm has its own hand, the other one is the face.
      const real = hand(0.33, 0.6, 'Right', 0.7)
      expect(assignHands([face, real], armNearby, 1.33)).toEqual({ leftHand: null, rightHand: real.points })
    })
  })
})
