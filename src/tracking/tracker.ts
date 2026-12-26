import { assignHands } from '../core/assignHands'
import type { Point, TrackedFrame } from '../core/types'
import { toWholePicture, WHOLE, zoomOn, type Area } from '../core/zoom'
import { Hands } from './hands'
import { Model } from './model'
import type { Processor } from './modelWorker'

export type { Processor }

/** The face changes slowly, so it is refreshed at most every 100 ms. */
const FACE_EVERY_MS = 100

type Picture = HTMLVideoElement | ImageBitmap

const sizeOf = (picture: Picture) =>
  picture instanceof HTMLVideoElement
    ? { width: picture.videoWidth, height: picture.videoHeight }
    : { width: picture.width, height: picture.height }

function cutOut(picture: Picture, area: Area): Promise<ImageBitmap> {
  if (area === WHOLE) return createImageBitmap(picture)
  const { width, height } = sizeOf(picture)
  const inPixels = [area.x * width, area.y * height, area.width * width, area.height * height] as const
  const [x, y, w, h] = inPixels.map(Math.round) as [number, number, number, number]
  return createImageBitmap(picture, x, y, w, h)
}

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
  /** The part of the picture that the hand and face models see. It comes from the image before. */
  let area = WHOLE

  const refreshFace = async (picture: Picture, time: number) => {
    if (faceBusy || time - faceTime < FACE_EVERY_MS) return
    faceBusy = true
    faceTime = time
    const cut = area
    try {
      const points = await face.detect(await cutOut(picture, cut))
      lastFace = points && toWholePicture(points, cut)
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
      const { width, height } = sizeOf(picture)
      const aspect = width / height
      const cut = area
      // The face runs alongside and does not hold up the hands.
      refreshFace(picture, time).catch((error: unknown) => console.error(error))

      // Both images are taken now, so hands and body show the same moment.
      const [handImage, bodyImage] = await Promise.all([
        cutOut(picture, cut),
        createImageBitmap(picture),
      ])
      const [seenHands, bodyPoints] = await Promise.all([
        hands.detect(handImage),
        body.detect(bodyImage),
      ]).catch(giveUp)
      const foundHands = seenHands.map((hand) => ({ ...hand, points: toWholePicture(hand.points, cut) }))
      area = zoomOn(bodyPoints, aspect, cut, foundHands.length > 0)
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
