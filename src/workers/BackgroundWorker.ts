import type { Reply } from './answer'

/** Page side: a background thread that answers every message we send it. */
export class BackgroundWorker<Message> {
  private readonly worker: Worker
  private readonly waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >()
  private nextId = 0

  /** `file` is the address that an `import … from './file?worker&url'` gives. */
  constructor(file: string) {
    this.worker = startWorker(file)
    this.worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      const question = this.waiting.get(data.id)
      this.waiting.delete(data.id)
      if ('error' in data) question?.reject(new Error(data.error))
      else question?.resolve(data.result)
    }
    this.worker.onerror = (event) => {
      const error = new Error(event.message || 'A background worker stopped')
      for (const question of this.waiting.values()) question.reject(error)
      this.waiting.clear()
    }
  }

  /**
   * Anything in `transfer` moves to the worker instead of being copied. A worker can also get
   * stuck without any error. With `patienceMs`, that counts as an error after so much time.
   */
  ask(message: Message, transfer: Transferable[] = [], patienceMs = Infinity): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const id = this.nextId++
      this.waiting.set(id, { resolve, reject })
      this.worker.postMessage({ id, message }, transfer)
      if (patienceMs === Infinity) return
      setTimeout(() => {
        if (this.waiting.delete(id)) reject(new Error('A background worker does not answer'))
      }, patienceMs)
    })
  }

  stop(): void {
    this.worker.terminate()
  }
}

/**
 * A worker loaded straight from a file ignores the page's security policy, so a
 * library could send data from there. A worker started from a blob inherits the
 * policy, and the browser keeps blocking everything but our own address.
 */
function startWorker(file: string): Worker {
  const address = new URL(file, document.baseURI).href
  const blob = new Blob([`import ${JSON.stringify(address)}`], { type: 'text/javascript' })
  return new Worker(URL.createObjectURL(blob), { type: 'module' })
}
