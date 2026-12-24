import { BackgroundWorker } from '../workers/BackgroundWorker'
import type { ModelMessage, ModelName, ModelResults, Processor } from './modelWorker'
import workerFile from './modelWorker?worker&url'

/** One tracking model running in its own background thread. */
export class Model<Name extends ModelName> {
  private readonly worker = new BackgroundWorker<ModelMessage>(workerFile)

  private constructor() {}

  static async load<Name extends ModelName>(
    name: Name,
    processor: Processor,
  ): Promise<Model<Name>> {
    const model = new Model<Name>()
    const base = new URL('mediapipe/', document.baseURI).href
    try {
      await model.worker.ask({ type: 'load', model: name, processor, base })
      return model
    } catch (error) {
      model.worker.stop()
      throw error
    }
  }

  /** Hands the image over to the worker, which frees it afterwards. */
  detect(image: ImageBitmap): Promise<ModelResults[Name]> {
    return this.worker.ask({ type: 'detect', image }, [image]) as Promise<ModelResults[Name]>
  }
}
