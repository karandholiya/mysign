import { describe, expect, it } from 'vitest'
import { POINTS_PER_IMAGE, toModelInput } from './modelInput'
import { testImage } from './testImages'

const at = (input: Float32Array, image: number, point: number) => {
  const start = (image * POINTS_PER_IMAGE + point) * 3
  return [...input.subarray(start, start + 3)]
}

describe('toModelInput', () => {
  const images = [testImage({ time: 0, right: 0 }), testImage({ time: 33, left: 0.5 })]
  const input = toModelInput(images)

  it('has x, y and z for 543 points in every image', () => {
    expect(input).toHaveLength(2 * 543 * 3)
  })

  it('puts the face first, then the left hand, then the right hand', () => {
    const { face, rightHand } = images[0]!
    expect(at(input, 0, 17)[1]).toBeCloseTo(face![17]!.y)
    expect(at(input, 0, 522 + 8)[0]).toBeCloseTo(rightHand![8]!.x)
    expect(at(input, 1, 468 + 8)[0]).toBeCloseTo(images[1]!.leftHand![8]!.x)
  })

  it('marks what was not seen as "not a number"', () => {
    expect(at(input, 0, 468)).toEqual([NaN, NaN, NaN])
    expect(at(input, 1, 522)).toEqual([NaN, NaN, NaN])
  })
})
