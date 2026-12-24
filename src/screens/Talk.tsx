import { useCallback, useEffect, useRef, useState } from 'react'
import { distanceAdvice } from '../core/distanceAdvice'
import { judge } from '../core/judge'
import { lookAlikes } from '../core/lookAlikes'
import { SignDetector, type Phase } from '../core/signDetector'
import type { TrackedFrame } from '../core/types'
import { useText } from '../i18n/LanguageContext'
import { american } from '../languages/american'
import type { Sign } from '../languages/types'
import { loadRecogniser, type Guess, type Recogniser } from '../recognition/recogniser'
import { useSpeech } from '../speech/useSpeech'
import { CameraView, type TrackingInfo } from '../tracking/CameraView'

const language = american
const spoken = (sign: Sign) => sign.say ?? sign.text

export function Talk() {
  const text = useText()
  const speech = useSpeech(language.speech)
  const [voiceOn, setVoiceOn] = useState(true)
  const [phrase, setPhrase] = useState<Sign[]>([])
  /** The most likely signs, when the app is not sure and has to ask. */
  const [choices, setChoices] = useState<Guess[]>([])
  /** Null until the camera and the trackers have started. */
  const [phase, setPhase] = useState<Phase | null>(null)
  const [advice, setAdvice] = useState<ReturnType<typeof distanceAdvice>>(null)
  const [thinking, setThinking] = useState(false)
  const { recogniser, failed, retry } = useRecogniser()
  const detector = useRef(new SignDetector())

  const addSign = useCallback(
    (sign: Sign) => {
      setChoices([])
      setPhrase((words) => [...words, sign])
      if (voiceOn) speech.say(spoken(sign))
    },
    [voiceOn, speech.say],
  )

  const recognise = async (images: TrackedFrame[]) => {
    if (!recogniser) return
    setThinking(true)
    try {
      const verdict = judge(await recogniser.recognise(images), language.limits)
      if (verdict.sure) addSign(verdict.guess.sign)
      else setChoices(verdict.choices)
    } catch (error) {
      console.error(error)
    } finally {
      setThinking(false)
    }
  }

  const onTrack = ({ frame }: TrackingInfo) => {
    const { phase, sign } = detector.current.add(frame)
    setPhase(phase)
    setAdvice(distanceAdvice(frame.body))
    if (sign) void recognise(sign)
  }

  const undo = () => {
    speech.stop()
    setPhrase((words) => words.slice(0, -1))
  }
  const clear = () => {
    speech.stop()
    setChoices([])
    setPhrase([])
  }
  const toggleVoice = () => {
    if (voiceOn) speech.stop()
    setVoiceOn(!voiceOn)
  }
  const repeat = () => {
    speech.stop()
    speech.say(phrase.map(spoken).join(', '))
  }

  const status = !recogniser || !phase ? 'loading' : thinking ? 'thinking' : phase
  const message = status === 'waiting' && (advice === 'closer' || advice === 'back') ? advice : status

  return (
    <main className="talk">
      <h1 className="talk__title">{text.languages[language.id]}</h1>
      <div className="talk__layout">
        <div className="talk__camera" data-status={status}>
          <CameraView onTrack={onTrack} />
          <p className="talk__status" role="status">
            {text.talk.status[message]}
          </p>
        </div>

        <section className="board" data-speaking={speech.speaking}>
          {choices.length > 0 && (
            <Question choices={choices} onChoose={addSign} onNone={() => setChoices([])} />
          )}
          <p className="board__phrase" aria-live="polite" data-length={sizeOf(phrase)}>
            {phrase.length === 0 && choices.length === 0 && <span className="board__empty">{text.talk.empty}</span>}
            {phrase.map((sign, index) => (
              <span key={index} className="board__word" lang="en">
                {sign.text}{' '}
              </span>
            ))}
          </p>
          <div className="board__sound">
            {speech.speaking && (
              <span className="board__speaking">
                <SoundWaves /> {text.talk.speaking}
              </span>
            )}
            {!speech.speaking && voiceOn && speech.state === 'blocked' && text.talk.voiceBlocked}
            {speech.state !== 'missing' && (
              <button className="link board__voice" onClick={toggleVoice}>
                {voiceOn ? text.talk.turnVoiceOff : text.talk.turnVoiceOn}
              </button>
            )}
          </div>
        </section>

        <div className="talk__actions">
          <button className="button" onClick={repeat} disabled={phrase.length === 0 || speech.state === 'missing'}>
            {text.talk.repeat}
          </button>
          <button className="button button--plain" onClick={undo} disabled={phrase.length === 0}>
            {text.talk.undo}
          </button>
          <button className="button button--plain" onClick={clear} disabled={phrase.length === 0}>
            {text.talk.clear}
          </button>
        </div>
      </div>

      {failed && (
        <div className="alert" role="alert">
          {text.talk.failed}{' '}
          <button className="link" onClick={retry}>
            {text.camera.retry}
          </button>
        </div>
      )}
      {speech.state === 'missing' && <p className="alert">{text.talk.voiceMissing}</p>}
      <p className="note">{text.talk.tips}</p>

      <details className="signs">
        <summary>{text.talk.known.replace('{count}', String(language.signs.length))}</summary>
        <ul lang="en">
          {language.signs
            .map((sign) => sign.text)
            .toSorted((a, b) => a.localeCompare(b, 'en'))
            .map((word) => (
              <li key={word}>{word}</li>
            ))}
        </ul>
      </details>
    </main>
  )
}

/** Shown when the app is not sure. It speaks only after the person has chosen. */
function Question({
  choices,
  onChoose,
  onNone,
}: {
  choices: Guess[]
  onChoose: (sign: Sign) => void
  onNone: () => void
}) {
  const text = useText()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
      const choice = choices[Number(event.key) - 1]
      if (choice) onChoose(choice.sign)
      else if (event.key === 'Escape') onNone()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [choices, onChoose, onNone])

  return (
    <div className="question" role="group" aria-labelledby="question">
      <p id="question" className="question__title" role="status">
        {lookAlikes(choices) ? text.talk.lookAlikes : text.talk.notSure}
      </p>
      <div className="question__choices">
        {choices.map(({ sign }, index) => (
          <button key={sign.text} className="choice" onClick={() => onChoose(sign)}>
            <kbd>{index + 1}</kbd> <span lang="en">{sign.text}</span>
          </button>
        ))}
      </div>
      <button className="link question__none" onClick={onNone}>
        {text.talk.noneOfThese}
      </button>
    </div>
  )
}

/** Long phrases get smaller letters, so that they still fit. */
function sizeOf(phrase: Sign[]): 'short' | 'medium' | 'long' {
  const letters = phrase.reduce((sum, { text }) => sum + text.length + 1, 0)
  return letters < 24 ? 'short' : letters < 60 ? 'medium' : 'long'
}

function useRecogniser() {
  const [recogniser, setRecogniser] = useState<Recogniser | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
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
  }, [attempt])

  const retry = () => {
    setFailed(false)
    setAttempt((n) => n + 1)
  }
  return { recogniser, failed, retry }
}

/** Shows sound to people who cannot hear it. */
function SoundWaves() {
  return (
    <span className="waves" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  )
}
