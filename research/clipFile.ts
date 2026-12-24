import type { BodyPoint, Point, TrackedFrame } from '../src/core/types'

/**
 * Saves tracked clips as small files: whole numbers instead of text, and only the face
 * points that the sign models read (lips, nose and eyes).
 */
export const FACE_POINTS = [
  0, 61, 185, 40, 39, 37, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 78,
  191, 80, 81, 82, 13, 312, 311, 310, 415, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 1, 2, 98,
  327, 33, 7, 163, 144, 145, 153, 154, 155, 133, 246, 161, 160, 159, 158, 157, 173, 263, 249, 390,
  373, 374, 380, 381, 382, 362, 466, 388, 387, 386, 385, 384, 398,
]
const SCALE = 8192 // keeps values from -4 to 4 with a precision of about 0.0001
const MISSING = -32768
const PER_IMAGE = 21 * 3 + 21 * 3 + 33 * 4 + FACE_POINTS.length * 3

export function packClip(images: TrackedFrame[]): ArrayBuffer {
  const buffer = new ArrayBuffer(8 + images.length * (4 + PER_IMAGE * 2))
  const head = new Float32Array(buffer, 0, 2 + images.length)
  head[0] = images.length
  head[1] = images[0]?.aspect ?? 1
  const values = new Int16Array(buffer, head.byteLength)
  let at = 0
  const write = (value: number | undefined) => {
    values[at++] =
      value === undefined ? MISSING : Math.max(-32767, Math.min(32767, Math.round(value * SCALE)))
  }
  images.forEach((image, index) => {
    head[2 + index] = image.time - images[0]!.time
    for (const hand of [image.leftHand, image.rightHand]) {
      for (let i = 0; i < 21; i++) for (const axis of ['x', 'y', 'z'] as const) write(hand?.[i]?.[axis])
    }
    for (let i = 0; i < 33; i++) {
      for (const axis of ['x', 'y', 'z', 'visibility'] as const) write(image.body?.[i]?.[axis])
    }
    for (const i of FACE_POINTS) for (const axis of ['x', 'y', 'z'] as const) write(image.face?.[i]?.[axis])
  })
  return buffer
}

export function unpackClip(buffer: ArrayBuffer): TrackedFrame[] {
  const [count = 0, aspect = 1] = new Float32Array(buffer, 0, 2)
  const times = new Float32Array(buffer, 8, count)
  const values = new Int16Array(buffer, 8 + count * 4)
  let at = 0
  const read = () => {
    const value = values[at++]!
    return value === MISSING ? NaN : value / SCALE
  }
  const point = (): Point => ({ x: read(), y: read(), z: read() })
  const seen = <P extends Point>(points: P[]) => (Number.isNaN(points[0]!.x) ? null : points)
  return Array.from({ length: count }, (_, index) => {
    const leftHand = seen(Array.from({ length: 21 }, point))
    const rightHand = seen(Array.from({ length: 21 }, point))
    const body = seen(
      Array.from({ length: 33 }, (): BodyPoint => ({ ...point(), visibility: read() })),
    )
    const some = seen(FACE_POINTS.map(point))
    let face: Point[] | null = null
    if (some) {
      face = Array.from({ length: 478 }, () => ({ x: NaN, y: NaN, z: NaN }))
      FACE_POINTS.forEach((place, i) => (face![place] = some[i]!))
    }
    return { time: times[index]!, aspect, leftHand, rightHand, body, face }
  })
}
