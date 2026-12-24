import { assignHands } from '../core/assignHands'
import type { Point, TrackedFrame } from '../core/types'
import { Model } from './model'
import type { ModelName, Processor } from './modelWorker'

export type { Processor }

/** The face changes slowly, so it is refreshed at most every 100 ms. */
const FACE_EVERY_MS = 100

export interface Tracker {
  processor: Processor
  track(video: HTMLVideoElement): Promise<TrackedFrame>
}

let shared: Promise<Tracker> | null = null

/** Loads the models once and shares them between screens. */
export function loadTracker(): Promise<Tracker> {
  shared ??= createTracker().catch((error: unknown) => {
    shared = null // allow another try
    throw error
  })
  return shared
}

/** Uses the graphics chip when possible, otherwise the main processor. */
async function loadBest<Name extends ModelName>(name: Name) {
  try {
    return { model: await Model.load(name, 'GPU'), processor: 'GPU' as Processor }
  } catch (error) {
    console.warn(`${name}: no graphics acceleration, using the processor.`, error)
    return { model: await Model.load(name, 'CPU'), processor: 'CPU' as Processor }
  }
}

async function createTracker(): Promise<Tracker> {
  // Hands are the slowest and matter most, so they get the graphics chip to themselves.
  const [hands, body, face] = await Promise.all([
    loadBest('hands'),
    Model.load('body', 'CPU'),
    Model.load('face', 'CPU'),
  ])

  let lastFace: Point[] | null = null
  let faceTime = -Infinity
  let faceBusy = false

  const refreshFace = async (video: HTMLVideoElement, time: number) => {
    if (faceBusy || time - faceTime < FACE_EVERY_MS) return
    faceBusy = true
    faceTime = time
    try {
      lastFace = await face.detect(await createImageBitmap(video))
    } finally {
      faceBusy = false
    }
  }

  return {
    processor: hands.processor,
    async track(video) {
      const time = performance.now()
      const aspect = video.videoWidth / video.videoHeight
      // The face runs alongside and does not hold up the hands.
      refreshFace(video, time).catch((error: unknown) => console.error(error))

      // Both images are taken now, so hands and body show the same moment.
      const [handImage, bodyImage] = await Promise.all([
        createImageBitmap(video),
        createImageBitmap(video),
      ])
      const [foundHands, bodyPoints] = await Promise.all([
        hands.model.detect(handImage),
        body.detect(bodyImage),
      ])
      return {
        time,
        aspect,
        ...assignHands(foundHands, bodyPoints, aspect),
        body: bodyPoints,
        face: lastFace,
      }
    },
  }
}
