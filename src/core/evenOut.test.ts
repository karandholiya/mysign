import { describe, expect, it } from 'vitest'
import { evenOut } from './evenOut'
import { testImage } from './testImages'

describe('evenOut', () => {
  it('gives 30 images per second, whatever the camera speed was', () => {
    const slow = [0, 100, 200, 300, 400, 500].map((time) => testImage({ time, right: 0 }))
    const images = evenOut(slow)
    expect(images).toHaveLength(16)
    expect(images[1]!.time - images[0]!.time).toBeCloseTo(33.3, 1)
    expect(images.at(-1)!.time).toBeCloseTo(500)
  })

  it('blends a moving hand from its neighbours', () => {
    const images = evenOut([
      testImage({ time: 0, right: 0 }),
      testImage({ time: 100, right: 1 }),
    ])
    const heights = images.map((image) => image.rightHand![0]!.y)
    const [start, , , end] = heights
    expect(heights[1]).toBeCloseTo(start! + (end! - start!) / 3)
    expect(heights[2]).toBeCloseTo(start! + ((end! - start!) * 2) / 3)
  })

  it('does not invent a hand that was not seen', () => {
    const images = evenOut([
      testImage({ time: 0, right: 0 }),
      testImage({ time: 100, right: null }),
    ])
    expect(images.map((image) => image.rightHand !== null)).toEqual([true, true, false, false])
  })

  it('copes with nothing and with a single image', () => {
    expect(evenOut([])).toEqual([])
    expect(evenOut([testImage({ time: 5 })])).toHaveLength(1)
  })
})
