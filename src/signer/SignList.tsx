import { useText } from '../i18n/LanguageContext'
import type { SignLanguage } from '../languages/types'

/** All signs of a language, in alphabetical order. */
export function SignList({ language }: { language: SignLanguage }) {
  const text = useText()
  return (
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
  )
}
