import type { TrackedFrame } from './types'

/**
 * Width of the shoulders, as a share of the longer side of the picture. We filmed 60 Indian clips
 * again at other sizes. Thanks to the zoom, 87% were right even at 0.07. But a real webcam
 * makes worse pictures than those videos, so we stay careful. Near by: 0.33: 85%, 0.40: 80%, 0.45: 68%.
 */
const TOO_FAR = 0.1
const TOO_CLOSE = 0.4
/** In an upright phone picture there is more room below. Up to 0.53, American signs worked well. */
const TOO_CLOSE_UPRIGHT = 0.55

/** Tells the signer to come closer or to move back. Null when nobody is in the picture. */
export function distanceAdvice({
  body,
  aspect,
}: Pick<TrackedFrame, 'body' | 'aspect'>): 'closer' | 'back' | 'good' | null {
  const [left, right] = [body?.[11], body?.[12]]
  if (!left || !right) return null
  const width = Math.hypot((left.x - right.x) * aspect, left.y - right.y) / Math.max(aspect, 1)
  if (width < TOO_FAR) return 'closer'
  return width > (aspect < 1 ? TOO_CLOSE_UPRIGHT : TOO_CLOSE) ? 'back' : 'good'
}
