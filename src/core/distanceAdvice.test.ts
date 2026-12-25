import { describe, expect, it } from 'vitest'
import { distanceAdvice } from './distanceAdvice'
import type { BodyPoint } from './types'

const WEBCAM = 4 / 3
const PHONE = 9 / 16

/** A body whose shoulders are this wide, as a share of the picture's width. */
function withShoulders(width: number, aspect = WEBCAM) {
  const body: BodyPoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))
  body[11]!.x = 0.5 + width / 2
  body[12]!.x = 0.5 - width / 2
  return { body, aspect }
}

describe('distanceAdvice', () => {
  it('is happy with a normal distance', () => {
    expect(distanceAdvice(withShoulders(0.3))).toBe('good')
  })

  it('asks a small person in the picture to come closer', () => {
    expect(distanceAdvice(withShoulders(0.14))).toBe('closer')
  })

  it('warns at the distances where most signs went wrong in our test, not where they went well', () => {
    expect(distanceAdvice(withShoulders(0.2))).toBe('closer')
    expect(distanceAdvice(withShoulders(0.24))).toBe('good')
    expect(distanceAdvice(withShoulders(0.39))).toBe('good')
  })

  it('asks a very large person in the picture to move back', () => {
    expect(distanceAdvice(withShoulders(0.45))).toBe('back')
  })

  it('does not send away somebody who holds a phone upright, because that works well', () => {
    expect(distanceAdvice(withShoulders(0.7, PHONE))).toBe('good')
  })

  it('works when the shoulders are the other way round', () => {
    const { body, aspect } = withShoulders(0.3)
    ;[body[11], body[12]] = [body[12]!, body[11]!]
    expect(distanceAdvice({ body, aspect })).toBe('good')
  })

  it('says nothing when it sees nobody', () => {
    expect(distanceAdvice({ body: null, aspect: WEBCAM })).toBeNull()
    expect(distanceAdvice({ body: [], aspect: WEBCAM })).toBeNull()
  })
})
