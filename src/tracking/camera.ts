export type CameraProblem = 'blocked' | 'missing' | 'busy' | 'insecure' | 'unknown'

export async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new DOMException('No camera access here', 'SecurityError')
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: 'user',
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 30 },
    },
  })
}

/** Turns a browser error into something we can explain to the user. */
export function describeCameraError(error: unknown): CameraProblem {
  switch (error instanceof Error ? error.name : '') {
    case 'NotAllowedError':
      return 'blocked'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing'
    case 'NotReadableError':
    case 'AbortError':
      return 'busy'
    case 'SecurityError':
      return 'insecure'
    default:
      return 'unknown'
  }
}
