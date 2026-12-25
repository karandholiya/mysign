import { expect, it } from 'vitest'
import { SignDetector } from '../src/core/signDetector'
import { testImages } from '../src/core/testImages'
import type { TrackedFrame } from '../src/core/types'
import { raiseAndLower } from './raise'

const conversation = testImages(0, 400, { right: 0.4, left: 0.6 })

/** How many signs the app finds in these images. */
function signsIn(images: TrackedFrame[]): number {
  const detector = new SignDetector()
  return images.filter((image) => detector.add(image).sign !== null).length
}

it('lets the app find a sign that was cut out of a conversation', () => {
  expect(signsIn(conversation)).toBe(0) // the hands never go down
  for (const seed of [1, 2, 3, 4, 5]) expect(signsIn(raiseAndLower(conversation, seed))).toBe(1)
})

it('keeps the sign itself, and time runs forward without gaps', () => {
  const images = raiseAndLower(conversation, 7)
  expect(images.filter(({ time }) => time >= 0 && time < 397)).toHaveLength(conversation.length)
  images.slice(1).forEach(({ time }, i) => {
    expect(time).toBeGreaterThan(images[i]!.time)
    expect(time - images[i]!.time).toBeLessThan(40)
  })
})

it('gives the same result for the same seed only', () => {
  expect(raiseAndLower(conversation, 3)).toEqual(raiseAndLower(conversation, 3))
  expect(raiseAndLower(conversation, 3).length).not.toBe(raiseAndLower(conversation, 4).length)
})
