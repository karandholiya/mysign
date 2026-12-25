import { useCallback, useEffect, useState } from 'react'
import type { Verdict } from '../core/judge'
import { lookAlikes } from '../core/lookAlikes'
import { useLanguage, useText } from '../i18n/LanguageContext'
import type { Sign, SignLanguage } from '../languages/types'
import type { Guess } from '../recognition/recogniser'
import type { Speech } from '../speech/useSpeech'
import { LargePhrase } from './LargePhrase'
import { SignCamera } from './SignCamera'

const spoken = (sign: Sign) => sign.say ?? sign.text

interface Word {
  sign: Sign
  /** What else it could have been. */
  others: Guess[]
}

/** The app asks this about a new sign, or about the last word when the person says it is wrong. */
interface Doubt {
  choices: Guess[]
  replaces: boolean
}

interface Props {
  language: SignLanguage
  speech: Speech
}

/** Camera on one side, the recognised words in large text on the other. */
export function Signer({ language, speech }: Props) {
  const { text, language: shown } = useLanguage()
  const [voiceOn, setVoiceOn] = useState(true)
  const [phrase, setPhrase] = useState<Word[]>([])
  const [doubt, setDoubt] = useState<Doubt | null>(null)
  const [large, setLarge] = useState(false)

  const addWord = useCallback(
    (word: Word, replaces = false) => {
      setDoubt(null)
      setPhrase((words) => [...(replaces ? words.slice(0, -1) : words), word])
      if (voiceOn) speech.say(spoken(word.sign))
    },
    [voiceOn, speech.say],
  )
  const onSign = (verdict: Verdict<Guess>) => {
    if (verdict.sure) addWord({ sign: verdict.guess.sign, others: verdict.others })
    else setDoubt({ choices: verdict.choices, replaces: false })
  }
  const choose = useCallback(
    (guess: Guess) => {
      if (!doubt) return
      const others = doubt.choices.filter((other) => other !== guess)
      addWord({ sign: guess.sign, others }, doubt.replaces)
    },
    [doubt, addWord],
  )

  const undo = useCallback(() => {
    speech.stop()
    setDoubt(null)
    setPhrase((words) => words.slice(0, -1))
  }, [speech.stop])
  const chooseNone = useCallback(() => {
    if (doubt?.replaces) undo()
    else setDoubt(null)
  }, [doubt, undo])
  const clear = () => {
    speech.stop()
    setDoubt(null)
    setPhrase([])
  }
  const toggleVoice = () => {
    if (voiceOn) speech.stop()
    setVoiceOn(!voiceOn)
  }
  const repeat = () => {
    speech.stop()
    speech.say(phrase.map(({ sign }) => spoken(sign)).join(', '))
  }

  const others = phrase.at(-1)?.others ?? []

  return (
    <>
      <div className="talk__layout">
        <SignCamera language={language} onSign={onSign} />

        <section className="board" data-speaking={speech.speaking}>
          {doubt && (
            <Question {...doubt} lang={language.speech} onChoose={choose} onNone={chooseNone} />
          )}
          <p className="board__phrase" aria-live="polite" data-length={sizeOf(phrase)}>
            {phrase.length === 0 && !doubt && (
              <span className="board__empty">{text.talk.empty}</span>
            )}
            {phrase.map(({ sign }, index) => (
              <span key={index} className="board__word" lang={language.speech}>
                {sign.text}{' '}
              </span>
            ))}
          </p>
          <div className="board__sound">
            {!doubt && others.length > 0 && (
              <button
                className="link board__wrong"
                onClick={() => {
                  speech.stop()
                  setDoubt({ choices: others, replaces: true })
                }}
              >
                {text.talk.wrongWord}
              </button>
            )}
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
          <button
            className="button button--plain"
            onClick={() => setLarge(true)}
            disabled={phrase.length === 0}
          >
            {text.talk.showLarge}
          </button>
          <button className="button button--plain" onClick={undo} disabled={phrase.length === 0}>
            {text.talk.undo}
          </button>
          <button className="button button--plain" onClick={clear} disabled={phrase.length === 0}>
            {text.talk.clear}
          </button>
        </div>
      </div>
      {large && phrase.length > 0 && (
        <LargePhrase
          words={phrase.map(({ sign }) => sign.text)}
          lang={language.speech}
          onClose={() => setLarge(false)}
        />
      )}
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

/** Shown when the app is not sure, or was wrong. It speaks only after the person has chosen. */
function Question({
  choices,
  replaces,
  lang,
  onChoose,
  onNone,
}: Doubt & {
  lang: string
  onChoose: (guess: Guess) => void
  onNone: () => void
}) {
  const text = useText()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
      const choice = choices[Number(event.key) - 1]
      if (choice) onChoose(choice)
      else if (event.key === 'Escape') onNone()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [choices, onChoose, onNone])

  return (
    <div className="question" role="group" aria-labelledby="question">
      <p id="question" className="question__title" role="status">
        {replaces
          ? text.talk.whichWord
          : lookAlikes(choices)
            ? text.talk.lookAlikes
            : text.talk.notSure}
      </p>
      <div className="question__choices">
        {choices.map((guess, index) => (
          <button key={guess.sign.text} className="choice" onClick={() => onChoose(guess)}>
            <kbd>{index + 1}</kbd> <span lang={lang}>{guess.sign.text}</span>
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
function sizeOf(phrase: Word[]): 'short' | 'medium' | 'long' {
  const letters = phrase.reduce((sum, { sign }) => sum + sign.text.length + 1, 0)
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
