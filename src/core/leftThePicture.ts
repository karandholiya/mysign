import type { Point, TrackedFrame } from './types'

/**
 * How much of a sign may happen outside. Up to this share, the recordings of real signers were
 * recognised as well as always. Above it, only 12 of 20 were right.
 */
const TOO_MUCH = 0.3

/**
 * Says whether a hand was outside the picture for a good part of a sign. The lower edge does
 * not count: that is where hands come from, and it did no harm.
 */
export function leftThePicture(sign: TrackedFrame[]): boolean {
  const isOutside = ({ x, y }: Point) => x < 0 || x > 1 || y < 0
  const withHands = sign
    .map(({ leftHand, rightHand }) => [...(leftHand ?? []), ...(rightHand ?? [])])
    .filter((points) => points.length > 0)
  const outside = withHands.filter((points) => points.some(isOutside))
  return outside.length > TOO_MUCH * withHands.length
}
