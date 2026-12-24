import { FaceLandmarker, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Point, TrackedFrame } from '../core/types'

export const COLOURS = {
  leftHand: '#ffb81c',
  rightHand: '#5ce1e6',
  body: '#ffffff',
  face: '#f3b6ff',
}

type Lines = { start: number; end: number }[]

const FACE_LINES: Lines = [
  ...FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
  ...FaceLandmarker.FACE_LANDMARKS_LIPS,
  ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
  ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
  ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
  ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
]

/** Shoulders, arms and hips only: points 11 to 16, 23 and 24. */
const UPPER_BODY = new Set([11, 12, 13, 14, 15, 16, 23, 24])
const BODY_LINES: Lines = PoseLandmarker.POSE_CONNECTIONS.filter(
  ({ start, end }) => UPPER_BODY.has(start) && UPPER_BODY.has(end),
)

export function drawFrame(canvas: HTMLCanvasElement, frame: TrackedFrame): void {
  const context = canvas.getContext('2d')
  if (!context) return
  context.clearRect(0, 0, canvas.width, canvas.height)
  const unit = canvas.height / 480

  if (frame.face) drawLines(context, frame.face, FACE_LINES, COLOURS.face, 1.5 * unit)
  if (frame.body) {
    const body = frame.body
    const visible = BODY_LINES.filter(({ start, end }) =>
      [start, end].every((index) => (body[index]?.visibility ?? 0) > 0.5),
    )
    drawLines(context, body, visible, COLOURS.body, 4 * unit)
  }
  for (const side of ['leftHand', 'rightHand'] as const) {
    const hand = frame[side]
    if (!hand) continue
    drawLines(context, hand, HandLandmarker.HAND_CONNECTIONS, COLOURS[side], 3 * unit)
    drawDots(context, hand, COLOURS[side], 4 * unit)
  }
}

function drawLines(
  context: CanvasRenderingContext2D,
  points: Point[],
  lines: Lines,
  colour: string,
  width: number,
): void {
  const { width: w, height: h } = context.canvas
  context.strokeStyle = colour
  context.lineWidth = width
  context.lineCap = 'round'
  context.beginPath()
  for (const { start, end } of lines) {
    const from = points[start]
    const to = points[end]
    if (!from || !to) continue
    context.moveTo(from.x * w, from.y * h)
    context.lineTo(to.x * w, to.y * h)
  }
  context.stroke()
}

function drawDots(
  context: CanvasRenderingContext2D,
  points: Point[],
  colour: string,
  radius: number,
): void {
  const { width: w, height: h } = context.canvas
  context.fillStyle = colour
  context.beginPath()
  for (const point of points) {
    context.moveTo(point.x * w + radius, point.y * h)
    context.arc(point.x * w, point.y * h, radius, 0, Math.PI * 2)
  }
  context.fill()
}
