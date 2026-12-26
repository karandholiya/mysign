import { rankSigns } from '../core/chances'
import { evenOut } from '../core/evenOut'
import { applyLayer } from '../core/layer'
import { leaveOutLowHands } from '../core/lowHands'
import { toModelInput } from '../core/modelInput'
import { busyHandRight, describeMovement } from '../core/movement'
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

/** One sign takes about 40 ms. No answer for this long means that the model has stopped. */
const PATIENCE_MS = 15_000

const address = (path: string) => new URL(path, document.baseURI).href

/** Remembers the result, so that it is loaded once. After a failure it can be tried again. */
function once<Result>(load: () => Promise<Result>) {
  let loading: Promise<Result> | null = null
  const forget = () => {
    loading = null
  }
  const get = () =>
    (loading ??= load().catch((error: unknown) => {
      forget()
      throw error
    }))
  return Object.assign(get, { forget })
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
  try {
    return (await worker.ask({ type: 'score', input }, [input.buffer], PATIENCE_MS)) as SignAnswer
  } catch (error) {
    // The next sign starts with a fresh model.
    worker.stop()
    loadModel.forget()
    throw error
  }
}

/** All numbers that a language layer compares: the model's summary, then places and shapes of the hands. */
export async function describeSign(images: TrackedFrame[]): Promise<Float32Array> {
  const turned = busyHandRight(leaveOutLowHands(images))
  const { summary } = await askModel(turned)
  return Float32Array.from([...summary, ...describeMovement(turned)])
}

export async function loadRecogniser({ signs, layer }: SignLanguage): Promise<Recogniser> {
  await loadModel()
  return {
    async recognise(images) {
      const scores = layer
        ? applyLayer(layer, await describeSign(images))
        : (await askModel(images)).scores
      return rankSigns(scores).map(({ index, ...guess }) => ({ sign: signs[index]!, ...guess }))
    },
  }
}
