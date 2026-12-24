import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from '@mediapipe/tasks-vision'
import type { DetectedHand } from '../core/assignHands'
import type { BodyPoint, Point } from '../core/types'
import { answerMessages } from '../workers/answer'

export type Processor = 'GPU' | 'CPU'

/** What each model gives back for one image. */
export interface ModelResults {
  hands: DetectedHand[]
  body: BodyPoint[] | null
  face: Point[] | null
}
export type ModelName = keyof ModelResults

export type ModelMessage =
  | { type: 'load'; model: ModelName; processor: Processor; base: string }
  | { type: 'detect'; image: ImageBitmap }

type Detect = (image: ImageBitmap, time: number) => ModelResults[ModelName]

const toPoint = ({ x, y, z }: Point): Point => ({ x, y, z })

async function load(model: ModelName, processor: Processor, base: string): Promise<Detect> {
  const files = await FilesetResolver.forVisionTasks(`${base}wasm`, true)
  const options = (file: string) => ({
    baseOptions: { modelAssetPath: `${base}models/${file}.task`, delegate: processor },
    runningMode: 'VIDEO' as const,
  })

  switch (model) {
    case 'hands': {
      const task = await HandLandmarker.createFromOptions(files, {
        ...options('hand_landmarker'),
        numHands: 2,
      })
      return (image, time) => {
        const { landmarks, handedness } = task.detectForVideo(image, time)
        return landmarks.map((points, index): DetectedHand => {
          const guess = handedness[index]?.[0]
          return {
            points: points.map(toPoint),
            label: guess?.categoryName === 'Left' ? 'Left' : 'Right',
            score: guess?.score ?? 0,
          }
        })
      }
    }
    case 'body': {
      const task = await PoseLandmarker.createFromOptions(files, options('pose_landmarker_lite'))
      return (image, time) =>
        task
          .detectForVideo(image, time)
          .landmarks[0]?.map((point) => ({ ...toPoint(point), visibility: point.visibility ?? 0 })) ??
        null
    }
    case 'face': {
      const task = await FaceLandmarker.createFromOptions(files, options('face_landmarker'))
      return (image, time) =>
        task.detectForVideo(image, time).faceLandmarks[0]?.map(toPoint) ?? null
    }
  }
}

let detect: Detect | null = null

/** The first image is slow because the graphics chip prepares its programs, so do it early. */
async function warmUp(run: Detect) {
  const blank = await createImageBitmap(new ImageData(640, 480))
  run(blank, performance.now())
  blank.close()
}

answerMessages<ModelMessage>(async (message) => {
  if (message.type === 'load') {
    detect = await load(message.model, message.processor, message.base)
    await warmUp(detect)
    return null
  }
  if (!detect) throw new Error('The model is not loaded')
  try {
    // The worker's own clock always moves forward, which MediaPipe requires.
    return detect(message.image, performance.now())
  } finally {
    message.image.close()
  }
})
