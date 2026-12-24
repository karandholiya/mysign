import { useLanguage } from '../i18n/LanguageContext'
import { useSignLanguages } from '../languages/SignLanguages'
import { Signer } from '../signer/Signer'
import { useSpeech } from '../speech/useSpeech'

export function Talk() {
  const { text, language: shown } = useLanguage()
  const { current } = useSignLanguages()
  const speech = useSpeech(current.speech)
  return (
    <main className="talk">
      <h1 className="talk__title">{current.name[shown]}</h1>
      <Signer key={current.id} language={current} speech={speech} />
      <p className="note">
        {text.talk.tips} {current.layer === null && text.talk.oneHanded}
      </p>
      <a className="link" href="#/languages">{text.talk.known.replace('{count}', String(current.signs.length))}</a>
    </main>
  )
}
