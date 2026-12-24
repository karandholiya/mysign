import { describe, expect, it } from 'vitest'
import { assignHands, type DetectedHand } from './assignHands'
import type { BodyPoint } from './types'

const hand = (x: number, y: number, label: 'Left' | 'Right', score = 0.9): DetectedHand => ({
  points: Array.from({ length: 21 }, () => ({ x, y, z: 0 })),
  label,
  score,
})

/** In an unmirrored image, the signer's left wrist is on the image's right side. */
function body(left: [number, number], right: [number, number], visibility = 0.9): BodyPoint[] {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility }))
  points[15] = { x: left[0], y: left[1], z: 0, visibility }
  points[16] = { x: right[0], y: right[1], z: 0, visibility }
  return points
}

describe('assignHands', () => {
  it('returns nothing when no hand is seen', () => {
    expect(assignHands([], null, 1.33)).toEqual({ leftHand: null, rightHand: null })
  })

  it('uses the body wrists to correct swapped labels', () => {
    const onRight = hand(0.8, 0.5, 'Right')
    const onLeft = hand(0.2, 0.5, 'Left')
    const result = assignHands([onRight, onLeft], body([0.8, 0.5], [0.2, 0.5]), 1.33)
    expect(result.leftHand).toBe(onRight.points)
    expect(result.rightHand).toBe(onLeft.points)
  })

  it('corrects a single hand too', () => {
    const only = hand(0.8, 0.5, 'Right')
    expect(assignHands([only], body([0.8, 0.5], [0.2, 0.5]), 1.33)).toEqual({
      leftHand: only.points,
      rightHand: null,
    })
  })

  it('keeps the hand model labels when the wrists are too close to tell apart', () => {
    const a = hand(0.5, 0.5, 'Right')
    const b = hand(0.51, 0.5, 'Left', 0.8)
    const result = assignHands([a, b], body([0.5, 0.5], [0.51, 0.5]), 1.33)
    expect(result.rightHand).toBe(a.points)
    expect(result.leftHand).toBe(b.points)
  })

  it('ignores wrists the body model cannot see', () => {
    const only = hand(0.8, 0.5, 'Right')
    const result = assignHands([only], body([0.8, 0.5], [0.2, 0.5], 0.1), 1.33)
    expect(result.rightHand).toBe(only.points)
  })

  it('never loses a hand when both get the same label', () => {
    const sure = hand(0.3, 0.5, 'Left', 0.95)
    const unsure = hand(0.7, 0.5, 'Left', 0.6)
    const result = assignHands([unsure, sure], null, 1.33)
    expect(result.leftHand).toBe(sure.points)
    expect(result.rightHand).toBe(unsure.points)
  })
})
