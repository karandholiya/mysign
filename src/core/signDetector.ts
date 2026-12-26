import type { Point, TrackedFrame } from './types'

/** Hands lower than this, in shoulder widths below the shoulders, count as resting. */
const RESTING_DEPTH = 1.4
/** Keep a little of the movement from before the hands were up. */
const LEAD_IN_MS = 250
/** Hands must stay down this long, because tracking can lose a fast hand for a moment. */
const DOWN_MS = 400
/** The body model may stand in for a lost hand, but not for longer than this. */
const LOST_HAND_MS = 800
/** Quick signers show their hand for only 200 ms. With less than this, some movements became signs. */
const SHORTEST_MS = 180
const LONGEST_MS = 6000
/** After a pause like this (a hidden tab, for example) we start again. */
const BREAK_MS = 1000

const SHOULDERS = [11, 12] as const
const WRISTS = [15, 16] as const

/** 'too-long' means the hands stayed up, so we cannot tell where one sign ends. */
export type Phase = 'waiting' | 'signing' | 'too-long'

export interface Detection {
  phase: Phase
  /** The images of a sign that has just ended. */
  sign: TrackedFrame[] | null
  /** True when the hands were already up when the camera started: the beginning is missing. */
  cutOff?: boolean
}

/** Finds where a sign starts (a hand goes up) and ends (the hands go down again). */
export class SignDetector {
  private phase: Phase = 'waiting'
  private images: TrackedFrame[] = []
  /** Time of the first image since the camera started, or since a long pause. */
  private began: number | null = null
  /** The hands came up right after this moment: the last image without them. */
  private started = 0
  private lastUp = 0
  private lastSeenUp = 0

  /** Give it every tracked image, in order. */
  add(image: TrackedFrame): Detection {
    const { time } = image
    if (time - (this.images.at(-1)?.time ?? time) > BREAK_MS) {
      this.reset()
      this.began = null
    }
    this.began ??= time

    const seenUp = isUp(image.leftHand?.[0], image) || isUp(image.rightHand?.[0], image)
    if (seenUp) this.lastSeenUp = time
    const up = seenUp || (time - this.lastSeenUp < LOST_HAND_MS && hasWristUp(image))
    if (up) this.lastUp = time
    const previous = this.images.at(-1)?.time ?? time
    this.images.push(image)

    if (this.phase === 'waiting') {
      this.images = this.images.filter((old) => time - old.time <= LEAD_IN_MS)
      if (seenUp) {
        this.phase = 'signing'
        this.started = previous
      }
    } else if (time - this.lastUp >= DOWN_MS) {
      return this.finish()
    } else if (time - this.started > LONGEST_MS) {
      this.phase = 'too-long'
      this.images = [image]
    }
    return { phase: this.phase, sign: null }
  }

  private finish(): Detection {
    const { phase, started, lastUp, images } = this
    this.reset()
    const isSign = phase === 'signing' && lastUp - started >= SHORTEST_MS
    if (!isSign) return { phase: 'waiting', sign: null }
    return {
      phase: 'waiting',
      sign: images.filter(({ time }) => time <= lastUp),
      cutOff: images[0]!.time === this.began,
    }
  }

  private reset(): void {
    this.phase = 'waiting'
    this.images = []
  }
}

/** True when a wrist is higher than the resting line below the shoulders. */
function isUp(wrist: Point | undefined, { body, aspect }: TrackedFrame): boolean {
  if (!wrist) return false
  const [left, right] = SHOULDERS.map((index) => body?.[index])
  if (!left || !right) return true // no body to compare with, but the hand is in the picture
  const width = Math.hypot((left.x - right.x) * aspect, left.y - right.y)
  return wrist.y < (left.y + right.y) / 2 + width * RESTING_DEPTH
}

/** The body model still sees a raised wrist, even if the hand itself was lost. */
function hasWristUp(image: TrackedFrame): boolean {
  return WRISTS.some((index) => {
    const wrist = image.body?.[index]
    return !!wrist && wrist.visibility > 0.6 && wrist.y < 0.95 && isUp(wrist, image)
  })
}
