import { useEffect, useRef, useState } from 'react'
import { SpeedMeter, type Speed } from '../core/speedMeter'
import type { TrackedFrame } from '../core/types'
import { useText } from '../i18n/LanguageContext'
import { describeCameraError, openCamera, type CameraProblem } from './camera'
import { drawFrame } from './draw'
import { loadTracker, type Processor } from './tracker'

export interface TrackingInfo {
  frame: TrackedFrame
  speed: Speed
  processor: Processor
  /** False in the first seconds, when images can still get lost. */
  settled: boolean
}

type Status = 'starting' | 'running' | 'model-failed' | CameraProblem

/**
 * Shows the camera with the tracked skeleton on top.
 * `onTrack` is called for every tracked image, up to 30 times a second.
 */
export function CameraView({ onTrack }: { onTrack: (info: TrackingInfo) => void }) {
  const text = useText()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onTrackRef = useRef(onTrack)
  const [status, setStatus] = useState<Status>('starting')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    onTrackRef.current = onTrack
  })

  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    let stopped = false
    let stream: MediaStream | null = null
    let request = 0
    let meter = new SpeedMeter()
    // While the page was hidden there were no images, but that does not mean a slow device.
    const startMeter = () => {
      meter = new SpeedMeter()
    }
    document.addEventListener('visibilitychange', startMeter)

    const stop = () => {
      stopped = true
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', startMeter)
      stream?.getTracks().forEach((track) => track.stop())
      video.srcObject = null
    }
    const fail = (problem: Status, error: unknown) => {
      if (stopped) return
      console.error(error)
      stop()
      setStatus(problem)
    }

    const start = async () => {
      setStatus('starting')
      // Start loading the models while the user answers the camera question.
      const loading = loadTracker()
      loading.catch(() => {}) // reported below, once the camera is open
      try {
        const opened = await openCamera()
        if (stopped) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        opened.getVideoTracks()[0]?.addEventListener('ended', () =>
          fail('busy', new Error('The camera was disconnected')),
        )
        video.srcObject = opened
        await video.play()
      } catch (error) {
        return fail(describeCameraError(error), error)
      }

      try {
        const tracker = await loading
        if (stopped) return
        setStatus('running')

        let lastImage = -1
        let wasSettled = tracker.settled
        let busy = false
        const trackImage = async () => {
          busy = true
          try {
            const frame = await tracker.track(video)
            if (stopped) return
            const speed = meter.add(frame.time, performance.now() - frame.time)
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth
              canvas.height = video.videoHeight
            }
            drawFrame(canvas, frame)
            const { processor, settled } = tracker
            // Pauses at the start are normal, so the real measuring begins after them.
            if (settled && !wasSettled) startMeter()
            wasSettled = settled
            onTrackRef.current({ frame, speed, processor, settled })
          } catch (error) {
            fail('model-failed', error)
          } finally {
            busy = false
          }
          trackNewImage() // the next image is often waiting already
        }
        const trackNewImage = () => {
          // Skip while the last image is being tracked or no new one has arrived.
          if (stopped || busy || video.currentTime === lastImage || video.videoWidth === 0) return
          lastImage = video.currentTime
          void trackImage()
        }
        const loop = () => {
          if (stopped) return
          request = requestAnimationFrame(loop)
          trackNewImage()
        }
        loop()
      } catch (error) {
        fail('model-failed', error)
      }
    }

    void start()
    return stop
  }, [attempt])

  return (
    <div className="stage" data-status={status}>
      <div className="stage__mirror">
        <video ref={videoRef} playsInline muted aria-label={text.camera.videoLabel} />
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      {status !== 'running' && (
        <div className="stage__message" role="status">
          {status === 'starting' ? (
            <>
              <span className="spinner" aria-hidden="true" />
              <p>{text.camera.starting}</p>
            </>
          ) : (
            <>
              <p>{text.camera.problems[status]}</p>
              <button className="button" onClick={() => setAttempt((n) => n + 1)}>
                {text.camera.retry}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
