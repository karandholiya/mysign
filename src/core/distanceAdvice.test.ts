import { describe, expect, it } from 'vitest'
import { distanceAdvice } from './distanceAdvice'
import type { BodyPoint } from './types'

/** A body whose shoulders are this wide, as a share of the picture. */
function bodyWithShoulders(width: number): BodyPoint[] {
  const body = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))
  body[11]!.x = 0.5 + width / 2
  body[12]!.x = 0.5 - width / 2
  return body
}

// Remove `.skip` once you have written distanceAdvice.
describe.skip('distanceAdvice', () => {
  it('is happy with a normal distance', () => {
    expect(distanceAdvice(bodyWithShoulders(0.3))).toBe('good')
  })

  it('asks a small person in the picture to come closer', () => {
    expect(distanceAdvice(bodyWithShoulders(0.08))).toBe('closer')
  })

  it('asks a very large person in the picture to move back', () => {
    expect(distanceAdvice(bodyWithShoulders(0.7))).toBe('back')
  })

  it('works when the shoulders are the other way round', () => {
    const body = bodyWithShoulders(0.3)
    ;[body[11], body[12]] = [body[12]!, body[11]!]
    expect(distanceAdvice(body)).toBe('good')
  })

  it('says nothing when it sees nobody', () => {
    expect(distanceAdvice(null)).toBeNull()
    expect(distanceAdvice([])).toBeNull()
  })
})
