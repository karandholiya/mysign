/** A pause this long between two images can hide a whole sign of a quick signer. */
const PAUSE_MS = 500
/** Long enough to read the message about it. */
const REMEMBER_MS = 5000

export interface Speed {
  /** Camera images fully tracked per second. */
  fps: number
  /** Average tracking work per image, in milliseconds. */
  workMs: number
  /** True for a few seconds after a long pause between two images. */
  stuttered: boolean
}

/** Measures real tracking speed over a sliding window. */
export class SpeedMeter {
  private samples: { time: number; workMs: number }[] = []
  private pausedAt = -Infinity

  constructor(private readonly windowMs = 2000) {}

  add(time: number, workMs: number): Speed {
    if (time - (this.samples.at(-1)?.time ?? time) >= PAUSE_MS) this.pausedAt = time
    this.samples.push({ time, workMs })
    this.samples = this.samples.filter((sample) => time - sample.time <= this.windowMs)
    const first = this.samples[0]
    const span = first ? time - first.time : 0
    const total = this.samples.reduce((sum, sample) => sum + sample.workMs, 0)
    return {
      fps: span > 0 ? ((this.samples.length - 1) * 1000) / span : 0,
      workMs: total / this.samples.length,
      stuttered: time - this.pausedAt < REMEMBER_MS,
    }
  }
}
