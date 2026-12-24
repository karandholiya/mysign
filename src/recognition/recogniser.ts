import { rankSigns } from '../core/chances'
import { evenOut } from '../core/evenOut'
import { toModelInput } from '../core/modelInput'
import type { TrackedFrame } from '../core/types'
import type { Sign, SignLanguage } from '../languages/types'
import { BackgroundWorker } from '../workers/BackgroundWorker'
import type { SignMessage } from './signWorker'
import workerFile from './signWorker?worker&url'

export interface Guess {
  sign: Sign
  /** From 0 to 1. */
  chance: number
}

export interface Recogniser {
  /** Compares one sign with every sign of the language. The most likely comes first. */
  recognise(images: TrackedFrame[]): Promise<Guess[]>
}

const loaded = new Map<string, Promise<Recogniser>>()

/** Loads a language once and shares it between screens. */
export function loadRecogniser(language: SignLanguage): Promise<Recogniser> {
  const existing = loaded.get(language.id)
  if (existing) return existing
  const loading = createRecogniser(language).catch((error: unknown) => {
    loaded.delete(language.id) // allow another try
    throw error
  })
  loaded.set(language.id, loading)
  return loading
}

async function createRecogniser({ model, signs }: SignLanguage): Promise<Recogniser> {
  const worker = new BackgroundWorker<SignMessage>(workerFile)
  const address = (path: string) => new URL(path, document.baseURI).href
  try {
    await worker.ask({ type: 'load', engine: address('litert/'), model: address(`signs/${model}`) })
  } catch (error) {
    worker.stop()
    throw error
  }
  return {
    async recognise(images) {
      const input = toModelInput(evenOut(images))
      const scores = await worker.ask({ type: 'score', input }, [input.buffer])
      return rankSigns(scores as Float32Array).map(({ index, chance }) => ({
        sign: signs[index]!,
        chance,
      }))
    },
  }
}
