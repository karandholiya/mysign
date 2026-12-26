import { useEffect, useRef, useState } from 'react'
import { distanceAdvice } from '../core/distanceAdvice'
import { judge, type Verdict } from '../core/judge'
import { leftThePicture } from '../core/leftThePicture'
import { SignDetector, type Phase } from '../core/signDetector'
import { Steady } from '../core/steady'
import type { TrackedFrame } from '../core/types'
import { useText } from '../i18n/LanguageContext'
import type { SignLanguage } from '../languages/types'
import { loadRecogniser, type Guess, type Recogniser } from '../recognition/recogniser'
import { CameraView, type TrackingInfo } from '../tracking/CameraView'

/**
 * Images per second. Below this, signs get lost. With 7.5, 88.2% of the American signs were
 * still right, and we did not test less.
 */
const TOO_SLOW = 7
/** A hint appears only after its reason has lasted this long. */
const HINT_AFTER_MS = 2000

type Hint = 'slow' | 'closer' | 'back' | null

interface Props {
  language: SignLanguage
  /** Called after every sign, with what the app made of it. */
  onSign: (verdict: Verdict<Guess>) => void
}

/** The camera, and below it what the app is doing right now. */
export function SignCamera({ language, onSign }: Props) {
  const text = useText()
  /** Null until the camera and the trackers have started. */
  const [phase, setPhase] = useState<Phase | null>(null)
  const [hint, setHint] = useState<Hint>(null)
  const [settled, setSettled] = useState(false)
  /** True after a sign with a hand outside the picture, until the next sign. */
  const [outside, setOutside] = useState(false)
  const [thinking, setThinking] = useState(false)
  /** True when the model could not judge the last sign. */
  const [broken, setBroken] = useState(false)
  const { recogniser, failed, retry } = useRecogniser(language)
  const detector = useRef(new SignDetector())
  const hints = useRef(new Steady<Hint>(null, HINT_AFTER_MS))

  const recognise = async (images: TrackedFrame[]) => {
    if (!recogniser) return
    setThinking(true)
    try {
      onSign(judge(await recogniser.recognise(images), language.limits))
      setBroken(false)
    } catch (error) {
      console.error(error)
      setBroken(true)
    } finally {
      setThinking(false)
    }
  }

  const onTrack = ({ frame, speed, settled }: TrackingInfo) => {
    setSettled(settled)
    const { phase, sign, cutOff } = detector.current.add(frame)
    setPhase(phase)
    if (sign) setOutside(leftThePicture(sign))
    if (sign && !cutOff) void recognise(sign)

    // While things are still loading, every device is slow.
    const isSlow = recogniser !== null && settled && (speed.fps < TOO_SLOW || speed.stuttered)
    const distance = distanceAdvice(frame)
    setHint(hints.current.add(frame.time, isSlow ? 'slow' : distance === 'good' ? null : distance))
  }

  const status = !recogniser || !phase ? 'loading' : thinking ? 'thinking' : phase
  const advice = hint ?? (outside ? 'outside' : 'waiting')
  const message = status !== 'waiting' ? status : settled ? advice : 'settling'

  return (
    <div className="talk__camera" data-status={status}>
      <CameraView onTrack={onTrack} />
      {failed || broken ? (
        <p className="talk__status" role="alert">
          {text.talk.failed}
          <button className="link" onClick={failed ? retry : () => setBroken(false)}>
            {text.camera.retry}
          </button>
        </p>
      ) : (
        <p className="talk__status" role="status">
          {text.talk.status[message]}
        </p>
      )}
    </div>
  )
}

function useRecogniser(language: SignLanguage) {
  const [recogniser, setRecogniser] = useState<Recogniser | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    setRecogniser(null)
    loadRecogniser(language).then(
      (loaded) => current && setRecogniser(loaded),
      (error: unknown) => {
        console.error(error)
        if (current) setFailed(true)
      },
    )
    return () => {
      current = false
    }
  }, [language, attempt])

  const retry = () => {
    setFailed(false)
    setAttempt((n) => n + 1)
  }
  return { recogniser, failed, retry }
}
