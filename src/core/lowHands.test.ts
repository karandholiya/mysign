import { describe, expect, it } from 'vitest'
import { leaveOutLowHands } from './lowHands'
import { testImage } from './testImages'

/** Like testImage, with the nose 0.7 shoulder widths over the shoulders. */
function image(right: number | null, left: number | null = null) {
  const made = testImage({ time: 0, right, left })
  made.body![0] = { x: 0.5, y: 0.4 - 0.7 * 0.25, z: 0, visibility: 1 }
  return made
}

describe('leaveOutLowHands', () => {
  it('keeps a hand in front of the body, and leaves out one that hangs down', () => {
    const [result] = leaveOutLowHands([image(0.5, 2)])
    expect(result!.rightHand).not.toBeNull()
    expect(result!.leftHand).toBeNull()
  })

  it('leaves out a hand if only a part of it is too low, as the edge of a picture would', () => {
    const low = image(1.2)
    low.rightHand![12]!.y += 0.1
    expect(leaveOutLowHands([image(1.2)])[0]!.rightHand).not.toBeNull()
    expect(leaveOutLowHands([low])[0]!.rightHand).toBeNull()
  })

  it('changes nothing when it does not see the body', () => {
    const blind = { ...image(2), body: null }
    expect(leaveOutLowHands([blind])[0]!.rightHand).not.toBeNull()
  })
})
