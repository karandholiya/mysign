import { useText } from '../i18n/LanguageContext'
import { american } from '../languages/american'
import { Signer } from '../signer/Signer'
import { SignList } from '../signer/SignList'
import { useSpeech } from '../speech/useSpeech'

const language = american

export function Talk() {
  const text = useText()
  const speech = useSpeech(language.speech)
  return (
    <main className="talk">
      <h1 className="talk__title">{text.languages[language.id]}</h1>
      <Signer language={language} speech={speech} />
      <p className="note">{text.talk.tips}</p>
      <SignList language={language} />
    </main>
  )
}
