import { useEffect, useRef, useState } from 'react'
import { distanceAdvice } from '../core/distanceAdvice'
import { judge, type Verdict } from '../core/judge'
import { SignDetector, type Phase } from '../core/signDetector'
import type { TrackedFrame } from '../core/types'
import { useText } from '../i18n/LanguageContext'
import type { SignLanguage } from '../languages/types'
import { loadRecogniser, type Guess, type Recogniser } from '../recognition/recogniser'
import { CameraView, type TrackingInfo } from '../tracking/CameraView'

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
  const [advice, setAdvice] = useState<ReturnType<typeof distanceAdvice>>(null)
  const [thinking, setThinking] = useState(false)
  const { recogniser, failed, retry } = useRecogniser(language)
  const detector = useRef(new SignDetector())

  const recognise = async (images: TrackedFrame[]) => {
    if (!recogniser) return
    setThinking(true)
    try {
      onSign(judge(await recogniser.recognise(images), language.limits))
    } catch (error) {
      console.error(error)
    } finally {
      setThinking(false)
    }
  }

  const onTrack = ({ frame }: TrackingInfo) => {
    const { phase, sign, cutOff } = detector.current.add(frame)
    setPhase(phase)
    setAdvice(distanceAdvice(frame.body))
    if (sign && !cutOff) void recognise(sign)
  }

  const status = !recogniser || !phase ? 'loading' : thinking ? 'thinking' : phase
  const message = status === 'waiting' && (advice === 'closer' || advice === 'back') ? advice : status

  return (
    <div className="talk__camera" data-status={status}>
      <CameraView onTrack={onTrack} />
      {failed ? (
        <p className="talk__status" role="alert">
          {text.talk.failed}
          <button className="link" onClick={retry}>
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
