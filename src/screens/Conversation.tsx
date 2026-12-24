import { useEffect, useRef, useState } from 'react'
import { useCaptions } from '../captions/useCaptions'
import { isQuestion } from '../core/isQuestion'
import { useLanguage } from '../i18n/LanguageContext'
import { useSignLanguages } from '../languages/SignLanguages'
import { Signer } from '../signer/Signer'
import { useSpeech } from '../speech/useSpeech'

/** Languages the other person can speak. Each name is written in its own language. */
const SPOKEN = {
  'en-US': 'English (US)',
  'en-GB': 'English (UK)',
  'en-IN': 'English (India)',
  'fr-FR': 'Français',
  'hi-IN': 'हिन्दी',
}
const STORAGE_KEY = 'mysign.spoken'

function firstChoice(interfaceLanguage: string): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && saved in SPOKEN) return saved
  if (interfaceLanguage === 'fr') return 'fr-FR'
  return navigator.language in SPOKEN ? navigator.language : 'en-US'
}

export function Conversation() {
  const { language, text } = useLanguage()
  const { current: signLanguage } = useSignLanguages()
  const [spoken, setSpoken] = useState(() => firstChoice(language))
  const speech = useSpeech(signLanguage.speech)
  const { state, problem, captions, ...actions } = useCaptions(spoken, speech.speaking)
  const words = text.conversation
  const listening = state === 'listening'
  const empty = captions.lines.length === 0 && !captions.current

  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight // show the newest words
  }, [captions])

  const choose = (lang: string) => {
    actions.stop()
    setSpoken(lang)
    localStorage.setItem(STORAGE_KEY, lang)
  }

  return (
    <main className="talk">
      <h1 className="talk__title">{words.title}</h1>

      <section className="captions" data-listening={listening} aria-label={words.theySay}>
        <div className="captions__bar">
          <span className="captions__state" role="status">
            {listening && <span className="captions__dot" aria-hidden="true" />}
            {listening && speech.speaking ? words.waiting : words.states[state]}
          </span>
          <label className="captions__language">
            {words.theySpeak}{' '}
            <select value={spoken} onChange={(event) => choose(event.target.value)}>
              {Object.entries(SPOKEN).map(([lang, name]) => (
                <option key={lang} value={lang} lang={lang}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div ref={box} className="captions__text" lang={spoken} aria-live="polite">
          {captions.lines.map((line, index) => (
            <p key={index} data-question={isQuestion(line) === true}>
              {line}
            </p>
          ))}
          {captions.current && <p className="captions__current">{captions.current}</p>}
          {empty && (
            <p className="captions__empty" lang={language}>
              {state === 'unavailable'
                ? words.unavailable
                : state === 'not-installed'
                  ? words.needsPack
                  : words.empty}
            </p>
          )}
        </div>

        <div className="captions__actions">
          {(state === 'not-installed' || state === 'installing') && (
            <button className="button" onClick={actions.install} disabled={state === 'installing'}>
              {state === 'installing' ? words.states.installing : words.install}
            </button>
          )}
          {state === 'ready' && (
            <button className="button" onClick={actions.start}>
              {words.start}
            </button>
          )}
          {listening && (
            <button className="button" onClick={actions.stop}>
              {words.stop}
            </button>
          )}
          {!empty && (
            <button className="button button--plain" onClick={actions.clear}>
              {text.talk.clear}
            </button>
          )}
        </div>
        {problem && (
          <p className="alert" role="alert">
            {words.problems[problem]}
          </p>
        )}
      </section>

      <Signer key={signLanguage.id} language={signLanguage} speech={speech} />
      <a className="link" href="#/languages">
        {signLanguage.name[language]}
      </a>
      <p className="note">{words.privacy}</p>
    </main>
  )
}
