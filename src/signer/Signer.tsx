import { useCallback, useEffect, useState } from 'react'
import type { Verdict } from '../core/judge'
import { lookAlikes } from '../core/lookAlikes'
import { useLanguage, useText } from '../i18n/LanguageContext'
import type { Sign, SignLanguage } from '../languages/types'
import type { Guess } from '../recognition/recogniser'
import type { Speech } from '../speech/useSpeech'
import { SignCamera } from './SignCamera'

const spoken = (sign: Sign) => sign.say ?? sign.text

interface Props {
  language: SignLanguage
  speech: Speech
}

/** Camera on one side, the recognised words in large text on the other. */
export function Signer({ language, speech }: Props) {
  const { text, language: shown } = useLanguage()
  const [voiceOn, setVoiceOn] = useState(true)
  const [phrase, setPhrase] = useState<Sign[]>([])
  /** The most likely signs, when the app is not sure and has to ask. */
  const [choices, setChoices] = useState<Guess[]>([])

  const addSign = useCallback(
    (sign: Sign) => {
      setChoices([])
      setPhrase((words) => [...words, sign])
      if (voiceOn) speech.say(spoken(sign))
    },
    [voiceOn, speech.say],
  )
  const onSign = (verdict: Verdict<Guess>) => {
    if (verdict.sure) addSign(verdict.guess.sign)
    else setChoices(verdict.choices)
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

  return (
    <>
      <div className="talk__layout">
        <SignCamera language={language} onSign={onSign} />

        <section className="board" data-speaking={speech.speaking}>
          {choices.length > 0 && (
            <Question
              choices={choices}
              lang={language.speech}
              onChoose={addSign}
              onNone={() => setChoices([])}
            />
          )}
          <p className="board__phrase" aria-live="polite" data-length={sizeOf(phrase)}>
            {phrase.length === 0 && choices.length === 0 && (
              <span className="board__empty">{text.talk.empty}</span>
            )}
            {phrase.map((sign, index) => (
              <span key={index} className="board__word" lang={language.speech}>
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
          <button
            className="button"
            onClick={repeat}
            disabled={phrase.length === 0 || speech.state === 'missing'}
          >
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
      {speech.state === 'missing' && (
        <p className="alert">
          {text.talk.voiceMissing.replace(
            '{language}',
            new Intl.DisplayNames([shown], { type: 'language' }).of(language.speech.split('-')[0]!) ?? '',
          )}
        </p>
      )}
    </>
  )
}

/** Shown when the app is not sure. It speaks only after the person has chosen. */
function Question({
  choices,
  lang,
  onChoose,
  onNone,
}: {
  choices: Guess[]
  lang: string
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
            <kbd>{index + 1}</kbd> <span lang={lang}>{sign.text}</span>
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
