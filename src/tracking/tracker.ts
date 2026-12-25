import { assignHands } from '../core/assignHands'
import type { Point, TrackedFrame } from '../core/types'
import { Hands } from './hands'
import { Model } from './model'
import type { Processor } from './modelWorker'

export type { Processor }

/** The face changes slowly, so it is refreshed at most every 100 ms. */
const FACE_EVERY_MS = 100

type Picture = HTMLVideoElement | ImageBitmap

export interface Tracker {
  /** Where the hands are being tracked at the moment. */
  readonly processor: Processor
  /** False in the first seconds, when images can still get lost. */
  readonly settled: boolean
  /** `time` is when the picture was taken, in milliseconds. */
  track(picture: Picture, time?: number): Promise<TrackedFrame>
}

let shared: Promise<Tracker> | null = null

/** Loads the models once and shares them between screens. */
export function loadTracker(useGraphics = true): Promise<Tracker> {
  shared ??= createTracker(useGraphics).catch((error: unknown) => {
    shared = null // allow another try
    throw error
  })
  return shared
}

async function createTracker(useGraphics: boolean): Promise<Tracker> {
  const [hands, body, face] = await Promise.all([
    Hands.load(useGraphics),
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

  /** Without this, "Try again" would get the same broken models. */
  const giveUp = (error: unknown): never => {
    for (const model of [hands, body, face]) model.stop()
    shared = null
    throw error
  }

  return {
    get processor() {
      return hands.processor
    },
    get settled() {
      return hands.settled
    },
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
        hands.detect(handImage),
        body.detect(bodyImage),
      ]).catch(giveUp)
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
