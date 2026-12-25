import { BackgroundWorker } from '../workers/BackgroundWorker'
import type { ModelMessage, ModelName, ModelResults, Processor } from './modelWorker'
import workerFile from './modelWorker?worker&url'

/** One image takes about 40 ms. No answer for this long means that the model has stopped. */
const PATIENCE_MS = 15_000

/** One tracking model running in its own background thread. */
export class Model<Name extends ModelName> {
  private readonly worker = new BackgroundWorker<ModelMessage>(workerFile)

  private constructor() {}

  static async load<Name extends ModelName>(
    name: Name,
    processor: Processor,
    patienceMs?: number,
  ): Promise<Model<Name>> {
    const model = new Model<Name>()
    const base = new URL('mediapipe/', document.baseURI).href
    try {
      await model.worker.ask({ type: 'load', model: name, processor, base }, [], patienceMs)
      return model
    } catch (error) {
      model.worker.stop()
      throw error
    }
  }

  /** Hands the image over to the worker, which frees it afterwards. */
  detect(image: ImageBitmap, patienceMs = PATIENCE_MS): Promise<ModelResults[Name]> {
    return this.worker.ask({ type: 'detect', image }, [image], patienceMs) as Promise<
      ModelResults[Name]
    >
  }

  stop(): void {
    this.worker.stop()
  }
}
