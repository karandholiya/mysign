export interface Speed {
  /** Camera images fully tracked per second. */
  fps: number
  /** Average tracking work per image, in milliseconds. */
  workMs: number
}

/** Measures real tracking speed over a sliding window. */
export class SpeedMeter {
  private samples: { time: number; workMs: number }[] = []

  constructor(private readonly windowMs = 2000) {}

  add(time: number, workMs: number): Speed {
    this.samples.push({ time, workMs })
    this.samples = this.samples.filter((sample) => time - sample.time <= this.windowMs)
    const first = this.samples[0]
    const span = first ? time - first.time : 0
    const total = this.samples.reduce((sum, sample) => sum + sample.workMs, 0)
    return {
      fps: span > 0 ? ((this.samples.length - 1) * 1000) / span : 0,
      workMs: total / this.samples.length,
    }
  }
}
