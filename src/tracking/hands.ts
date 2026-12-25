import type { DetectedHand } from '../core/assignHands'
import { Model } from './model'
import type { Processor } from './modelWorker'

/** After this long, the graphics chip will not get ready any more. */
const START_PATIENCE_MS = 60_000
/** One image takes about 30 ms. No answer for this long means that the graphics chip has stopped. */
const IMAGE_PATIENCE_MS = 5000

/**
 * The hand model is the slowest one and matters most, so it belongs on the graphics chip. But that
 * chip needs several seconds to get ready, and once in a while it never answers. So the hands
 * start on the main processor and move over when the graphics chip is ready. If the chip stops
 * later, for example after the laptop was asleep, they move back.
 */
export class Hands {
  /** Ready to take over before the next image. */
  private next: Model<'hands'> | null = null

  private constructor(
    private model: Model<'hands'>,
    public processor: Processor,
  ) {}

  static async load(useGraphics: boolean): Promise<Hands> {
    const main = Model.load('hands', 'CPU')
    if (!useGraphics) return new Hands(await main, 'CPU')
    const graphics = Model.load('hands', 'GPU', START_PATIENCE_MS)
    graphics.catch((error: unknown) => console.warn('No hands on the graphics chip.', error))

    const first = await Promise.any([
      main.then((model) => new Hands(model, 'CPU')),
      graphics.then((model) => new Hands(model, 'GPU')),
    ])
    if (first.processor === 'CPU') graphics.then((model) => (first.next = model), () => {})
    else main.then((model) => model.stop(), () => {})
    return first
  }

  async detect(image: ImageBitmap): Promise<DetectedHand[]> {
    if (this.next) {
      this.model.stop()
      ;[this.model, this.processor, this.next] = [this.next, 'GPU', null]
    }
    if (this.processor === 'CPU') return this.model.detect(image)
    try {
      return await this.model.detect(image, IMAGE_PATIENCE_MS)
    } catch (error) {
      console.warn('The graphics chip has stopped. The main processor takes over.', error)
      this.model.stop()
      this.model = await Model.load('hands', 'CPU')
      this.processor = 'CPU'
      return [] // this image is lost
    }
  }
}
