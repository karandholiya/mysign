import type { ModelName, ModelResults, Processor, Reply, Request } from './modelWorker'
import workerUrl from './modelWorker?worker&url'

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never

/** One tracking model running in its own background thread. */
export class Model<Name extends ModelName> {
  private readonly worker = createWorker()
  private readonly waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >()
  private nextId = 0

  private constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      const request = this.waiting.get(data.id)
      this.waiting.delete(data.id)
      if ('error' in data) request?.reject(new Error(data.error))
      else request?.resolve(data.result)
    }
    this.worker.onerror = (event) => {
      const error = new Error(event.message || 'A tracking worker stopped')
      for (const request of this.waiting.values()) request.reject(error)
      this.waiting.clear()
    }
  }

  static async load<Name extends ModelName>(
    name: Name,
    processor: Processor,
  ): Promise<Model<Name>> {
    const model = new Model<Name>()
    const base = new URL('mediapipe/', document.baseURI).href
    try {
      await model.send({ type: 'load', model: name, processor, base })
      return model
    } catch (error) {
      model.worker.terminate()
      throw error
    }
  }

  /** Hands the image over to the worker, which frees it afterwards. */
  detect(image: ImageBitmap): Promise<ModelResults[Name]> {
    return this.send({ type: 'detect', image }, [image]) as Promise<ModelResults[Name]>
  }

  close(): void {
    this.worker.terminate()
  }

  private send(message: WithoutId<Request>, transfer: Transferable[] = []): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const id = this.nextId++
      this.waiting.set(id, { resolve, reject })
      this.worker.postMessage({ ...message, id }, transfer)
    })
  }
}

/**
 * A worker loaded straight from a file ignores the page's security policy, so
 * MediaPipe could send its metrics from there. A worker started from a blob
 * inherits the policy, and the browser keeps blocking everything but our origin.
 */
function createWorker(): Worker {
  const address = new URL(workerUrl, document.baseURI).href
  const blob = new Blob([`import ${JSON.stringify(address)}`], { type: 'text/javascript' })
  const url = URL.createObjectURL(blob)
  return new Worker(url, { type: 'module' })
}
