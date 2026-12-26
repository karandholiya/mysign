import type { BodyPoint, Point, TrackedFrame } from './types'

/** Made-up tracked images for tests. They check the logic, not the real accuracy. */
export interface TestImage {
  time: number
  /** Wrist height in shoulder widths below the shoulders. Null means no hand in the picture. */
  right?: number | null
  left?: number | null
  /** The same for the body model's wrist. By default it agrees with the hand. */
  bodyWrist?: number | null
}

const SHOULDER_WIDTH = 0.25
const SHOULDER_Y = 0.4
const ASPECT = 4 / 3

const height = (depth: number) => SHOULDER_Y + depth * SHOULDER_WIDTH

function hand(x: number, depth: number | null): Point[] | null {
  if (depth === null) return null
  return Array.from({ length: 21 }, (_, i) => ({ x: x + i * 0.001, y: height(depth), z: 0 }))
}

export function testImage({ time, right = null, left = null, bodyWrist = right }: TestImage): TrackedFrame {
  const body = Array.from({ length: 33 }, (): BodyPoint => ({ x: 0.5, y: 0.9, z: 0, visibility: 0 }))
  const half = SHOULDER_WIDTH / ASPECT / 2
  body[11] = { x: 0.5 + half, y: SHOULDER_Y, z: 0, visibility: 1 }
  body[12] = { x: 0.5 - half, y: SHOULDER_Y, z: 0, visibility: 1 }
  if (bodyWrist !== null) body[16] = { x: 0.4, y: height(bodyWrist), z: 0, visibility: 0.9 }
  return {
    time,
    aspect: ASPECT,
    leftHand: hand(0.6, left),
    rightHand: hand(0.4, right),
    body,
    face: Array.from({ length: 478 }, (_, i) => ({ x: 0.5, y: 0.2 + i * 0.0001, z: 0 })),
  }
}

/** Images from `from` up to `to` milliseconds, about 28 per second. */
export function testImages(from: number, to: number, image: Omit<TestImage, 'time'>, step = 36): TrackedFrame[] {
  const images: TrackedFrame[] = []
  for (let time = from; time < to; time += step) images.push(testImage({ ...image, time }))
  return images
}
