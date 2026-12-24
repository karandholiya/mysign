import { loadAndCompile, loadLiteRt, Tensor } from '@litertjs/core'
import { POINTS_PER_IMAGE } from '../core/modelInput'
import { answerMessages } from '../workers/answer'
import { exposeSummary, setFrameCount } from './modelFile'

export type SignMessage =
  | { type: 'load'; engine: string; model: string }
  | { type: 'score'; input: Float32Array }

let model: Uint8Array | null = null

/**
 * LiteRT.js loads its engine with `importScripts`, which module workers do not allow.
 * So we import the engine ourselves and turn that call into one that does nothing.
 */
async function loadEngine(folder: string): Promise<void> {
  const { default: ModuleFactory } = await import(/* @vite-ignore */ `${folder}litert.js`)
  Object.assign(self, {
    ModuleFactory,
    Module: { locateFile: () => `${folder}litert.wasm` },
    importScripts: () => {},
  })
  await loadLiteRt(`${folder}litert.js`)
}

async function download(address: string): Promise<Uint8Array> {
  const read = async (cache?: RequestCache) => {
    const file = await fetch(address, { cache })
    if (!file.ok) throw new Error(`The sign model could not be loaded (${file.status})`)
    return new Uint8Array(await file.arrayBuffer())
  }
  // On the first visit the service worker saves the same file at the same moment. When
  // the browser's own cache is nearly full, that can fail, so try again without the cache.
  return read().catch(() => read('no-store'))
}

export interface SignAnswer {
  /** One raw score per American sign. */
  scores: Float32Array
  /** What the model noticed about the movement, before comparing it with American signs. */
  summary: Float32Array
}

async function score(input: Float32Array): Promise<SignAnswer> {
  if (!model) throw new Error('The sign model is not loaded')
  const images = input.length / POINTS_PER_IMAGE / 3
  setFrameCount(model, images)
  const compiled = await loadAndCompile(model, { accelerator: 'wasm' })
  // The engine does not clean up after itself, so everything is deleted by hand.
  const points = new Tensor(input, [images, POINTS_PER_IMAGE, 3])
  try {
    const outputs = await compiled.run([points])
    const [scores, ...parts] = outputs.map((output) => output.toTypedArray().slice() as Float32Array)
    outputs.forEach((output) => output.delete())
    if (!scores) throw new Error('The sign model gave no answer')
    const summary = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0))
    parts.reduce((at, part) => (summary.set(part, at), at + part.length), 0)
    return { scores, summary }
  } finally {
    points.delete()
    compiled.delete()
  }
}

answerMessages<SignMessage>(async (message) => {
  if (message.type === 'score') return score(message.input)

  const [file] = await Promise.all([download(message.model), loadEngine(message.engine)])
  model = exposeSummary(file)
  await score(new Float32Array(30 * POINTS_PER_IMAGE * 3).fill(NaN)) // the first run is slow
  return null
})
