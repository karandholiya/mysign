import { rankSigns } from '../core/chances'
import { evenOut } from '../core/evenOut'
import { applyLayer } from '../core/layer'
import { toModelInput } from '../core/modelInput'
import type { TrackedFrame } from '../core/types'
import type { Sign, SignLanguage } from '../languages/types'
import { BackgroundWorker } from '../workers/BackgroundWorker'
import type { SignAnswer, SignMessage } from './signWorker'
import workerFile from './signWorker?worker&url'

export interface Guess {
  sign: Sign
  /** From 0 to 1. */
  chance: number
  /** The model's raw score. */
  score: number
}

export interface Recogniser {
  /** Compares one sign with every sign of the language. The most likely comes first. */
  recognise(images: TrackedFrame[]): Promise<Guess[]>
}

const address = (path: string) => new URL(path, document.baseURI).href

/** Remembers the result, so that it is loaded once. After a failure it can be tried again. */
function once<Result>(load: () => Promise<Result>): () => Promise<Result> {
  let loading: Promise<Result> | null = null
  return () =>
    (loading ??= load().catch((error: unknown) => {
      loading = null
      throw error
    }))
}

/** All languages share one model. */
const loadModel = once(async () => {
  const worker = new BackgroundWorker<SignMessage>(workerFile)
  try {
    await worker.ask({
      type: 'load',
      engine: address('litert/'),
      model: address('signs/american.tflite'),
    })
  } catch (error) {
    worker.stop()
    throw error
  }
  return worker
})

export async function askModel(images: TrackedFrame[]): Promise<SignAnswer> {
  const worker = await loadModel()
  const input = toModelInput(evenOut(images))
  return (await worker.ask({ type: 'score', input }, [input.buffer])) as SignAnswer
}

export async function loadRecogniser({ signs, layer }: SignLanguage): Promise<Recogniser> {
  await loadModel()
  return {
    async recognise(images) {
      const answer = await askModel(images)
      const scores = layer ? applyLayer(layer, answer.summary) : answer.scores
      return rankSigns(scores).map(({ index, ...guess }) => ({ sign: signs[index]!, ...guess }))
    },
  }
}
