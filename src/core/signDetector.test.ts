import { describe, expect, it } from 'vitest'
import { SignDetector, type Detection } from './signDetector'
import { testImages } from './testImages'
import type { TrackedFrame } from './types'

const UP = { right: 0 }
const DOWN = { right: null }
/** Seen by the camera, but resting low. */
const RESTING = { right: 2 }

function run(images: TrackedFrame[]) {
  const detector = new SignDetector()
  const results: Detection[] = images.map((image) => detector.add(image))
  return {
    phases: results.map(({ phase }) => phase),
    signs: results.flatMap(({ sign }) => (sign ? [sign] : [])),
    cutOff: results.flatMap(({ sign, cutOff }) => (sign ? [cutOff] : [])),
  }
}
const lengthOf = (sign: TrackedFrame[]) => sign.at(-1)!.time - sign[0]!.time

describe('SignDetector', () => {
  it('finds one sign from hands up to hands down', () => {
    const { signs, phases } = run([
      ...testImages(0, 1000, DOWN),
      ...testImages(1000, 2200, UP),
      ...testImages(2200, 3200, DOWN),
    ])
    expect(signs).toHaveLength(1)
    // The sign itself lasts 1.2 s, plus a short lead-in, without the time the hands were down.
    expect(lengthOf(signs[0]!)).toBeGreaterThan(1200)
    expect(lengthOf(signs[0]!)).toBeLessThan(1550)
    expect(phases[0]).toBe('waiting')
    expect(phases).toContain('signing')
    expect(phases.at(-1)).toBe('waiting')
  })

  it('knows when it missed the beginning of a sign', () => {
    const { cutOff } = run([
      ...testImages(0, 800, UP), // the hands are up when the camera starts
      ...testImages(800, 1600, DOWN),
      ...testImages(1600, 2400, UP),
      ...testImages(2400, 3200, DOWN),
      // Then the tab was hidden for a while, and the hands are up when it comes back.
      ...testImages(9000, 9800, UP),
      ...testImages(9800, 10600, DOWN),
    ])
    expect(cutOff).toEqual([true, false, true])
  })

  it('finds two signs with the hands down in between', () => {
    const { signs } = run([
      ...testImages(0, 1000, UP),
      ...testImages(1000, 1700, DOWN),
      ...testImages(1700, 2700, UP),
      ...testImages(2700, 3400, DOWN),
    ])
    expect(signs).toHaveLength(2)
  })

  it('counts hands that are visible but low as resting', () => {
    const { signs } = run([
      ...testImages(0, 1000, UP),
      ...testImages(1000, 2000, RESTING),
    ])
    expect(signs).toHaveLength(1)
    expect(run(testImages(0, 2000, RESTING)).phases).not.toContain('signing')
  })

  it('also works with the left hand', () => {
    const { signs } = run([
      ...testImages(0, 1000, { left: 0 }),
      ...testImages(1000, 1700, DOWN),
    ])
    expect(signs).toHaveLength(1)
  })

  it('does not split a sign when tracking loses the hand for a moment', () => {
    const { signs } = run([
      ...testImages(0, 600, UP),
      ...testImages(600, 1200, { right: null, bodyWrist: 0 }),
      ...testImages(1200, 1800, UP),
      ...testImages(1800, 2500, DOWN),
    ])
    expect(signs).toHaveLength(1)
  })

  it('stops trusting the body model when the hand stays lost', () => {
    const { signs } = run([
      ...testImages(0, 1000, UP),
      ...testImages(1000, 3000, { right: null, bodyWrist: 0 }),
    ])
    expect(signs).toHaveLength(1)
  })

  it('ignores a hand that only passes by', () => {
    const { signs } = run([
      ...testImages(0, 500, DOWN),
      ...testImages(500, 620, UP),
      ...testImages(620, 2000, DOWN),
    ])
    expect(signs).toHaveLength(0)
  })

  it('does not lose the very short signs of quick signers', () => {
    const { signs } = run([
      ...testImages(0, 500, DOWN),
      ...testImages(500, 720, UP),
      ...testImages(720, 2000, DOWN),
    ])
    expect(signs).toHaveLength(1)
  })

  it('finds them on a slow device too, which sees only two images of the hand', () => {
    const { signs } = run([
      ...testImages(0, 500, DOWN, 125),
      ...testImages(500, 750, UP, 125),
      ...testImages(750, 2000, DOWN, 125),
    ])
    expect(signs).toHaveLength(1)
  })

  it('gives up when the hands stay raised, and recovers afterwards', () => {
    const { signs, phases } = run([
      ...testImages(0, 8000, UP),
      ...testImages(8000, 9000, DOWN),
      ...testImages(9000, 10000, UP),
      ...testImages(10000, 11000, DOWN),
    ])
    expect(phases).toContain('too-long')
    expect(signs).toHaveLength(1)
    expect(signs[0]![0]!.time).toBeGreaterThan(8500)
  })

  it('starts again after a long pause, such as a hidden tab', () => {
    const { signs } = run([
      ...testImages(0, 800, UP),
      ...testImages(20_000, 20_800, DOWN),
    ])
    expect(signs).toHaveLength(0)
  })
})
