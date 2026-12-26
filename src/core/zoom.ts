import type { BodyPoint, Point } from './types'

/** A part of the picture. All numbers are shares of the picture's width or height. */
export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export const WHOLE: Area = { x: 0, y: 0, width: 1, height: 1 }

/** Shoulders below this share of the picture's longer side are far away, so we zoom in. */
const FAR = 0.24
/** Zooming ends a little later than it starts, so that it does not switch on and off all the time. */
const NEAR = 0.27
/**
 * The cut-out is this many shoulder widths wide, like a webcam on a desk sees people. It is just as
 * high, because the hand model looks at squares: so the camera check can show low hands too.
 */
const SHOULDERS = 3.8
/** How much of a shoulder width we show above the nose, for hands over the head. */
const ABOVE_NOSE = 0.9

/**
 * Chooses the part of the picture for the hand and face models. They shrink every picture to about
 * 200 pixels, so the hands of somebody who sits far away would be only a few pixels wide.
 *
 * The models follow a hand from image to image, and they lose it when the cut-out jumps. So the
 * cut-out stays where it is until the person has really moved.
 */
export function zoomOn(body: BodyPoint[] | null, aspect: number, current: Area, isSigning: boolean): Area {
  const [nose, left, right] = [body?.[0], body?.[11], body?.[12]]
  if (!nose || !left || !right) return WHOLE

  // Everything here is measured in heights of the picture.
  const shoulders = Math.hypot((left.x - right.x) * aspect, left.y - right.y)
  const isFar = shoulders / Math.max(aspect, 1) < (current === WHOLE ? FAR : NEAR)
  if (!isFar || shoulders === 0) return WHOLE

  const size = SHOULDERS * shoulders
  const width = Math.min(size, aspect)
  const height = Math.min(size, 1)
  const middle = ((left.x + right.x) / 2) * aspect
  const area = {
    x: between(0, middle - width / 2, aspect - width) / aspect,
    y: between(0, nose.y - ABOVE_NOSE * shoulders, 1 - height),
    width: width / aspect,
    height,
  }
  return current !== WHOLE && isSimilar(area, current, isSigning ? 0.25 : 0.12) ? current : area
}

const between = (least: number, value: number, most: number) => Math.max(least, Math.min(value, most))

/** `limit` is a share of the cut-out's own size. */
function isSimilar(a: Area, b: Area, limit: number): boolean {
  return (
    Math.abs(a.width / b.width - 1) < limit &&
    Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < limit * b.width &&
    Math.abs(a.y + a.height / 2 - b.y - b.height / 2) < limit * b.height
  )
}

/** Turns points of a cut-out into points of the whole picture. */
export function toWholePicture(points: Point[], area: Area): Point[] {
  if (area === WHOLE) return points
  return points.map(({ x, y, z }) => ({
    x: area.x + x * area.width,
    y: area.y + y * area.height,
    z: z * area.width, // z counts in widths, like x
  }))
}
