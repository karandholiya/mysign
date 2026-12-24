import { assignHands } from '../core/assignHands'
import type { Point, TrackedFrame } from '../core/types'
import { Model } from './model'
import type { ModelName, Processor } from './modelWorker'

export type { Processor }

/** The face changes slowly, so it is refreshed at most every 100 ms. */
const FACE_EVERY_MS = 100

type Picture = HTMLVideoElement | ImageBitmap

export interface Tracker {
  processor: Processor
  /** `time` is when the picture was taken, in milliseconds. */
  track(picture: Picture, time?: number): Promise<TrackedFrame>
}

let shared: Promise<Tracker> | null = null

/**
 * Loads the models once and shares them between screens. The hands go to the first
 * processor that works: the graphics chip when possible, otherwise the main processor.
 */
export function loadTracker(processors: Processor[] = ['GPU', 'CPU']): Promise<Tracker> {
  shared ??= createTracker(processors).catch((error: unknown) => {
    shared = null // allow another try
    throw error
  })
  return shared
}

async function loadBest<Name extends ModelName>(name: Name, processors: Processor[]) {
  let problem: unknown
  for (const processor of processors) {
    try {
      return { model: await Model.load(name, processor), processor }
    } catch (error) {
      console.warn(`${name}: does not run on the ${processor}.`, error)
      problem = error
    }
  }
  throw problem
}

async function createTracker(processors: Processor[]): Promise<Tracker> {
  // Hands are the slowest and matter most, so they get the graphics chip to themselves.
  const [hands, body, face] = await Promise.all([
    loadBest('hands', processors),
    Model.load('body', 'CPU'),
    Model.load('face', 'CPU'),
  ])

  let lastFace: Point[] | null = null
  let faceTime = -Infinity
  let faceBusy = false

  const refreshFace = async (picture: Picture, time: number) => {
    if (faceBusy || time - faceTime < FACE_EVERY_MS) return
    faceBusy = true
    faceTime = time
    try {
      lastFace = await face.detect(await createImageBitmap(picture))
    } finally {
      faceBusy = false
    }
  }

  return {
    processor: hands.processor,
    async track(picture, time = performance.now()) {
      const aspect =
        picture instanceof HTMLVideoElement
          ? picture.videoWidth / picture.videoHeight
          : picture.width / picture.height
      // The face runs alongside and does not hold up the hands.
      refreshFace(picture, time).catch((error: unknown) => console.error(error))

      // Both images are taken now, so hands and body show the same moment.
      const [handImage, bodyImage] = await Promise.all([
        createImageBitmap(picture),
        createImageBitmap(picture),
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
