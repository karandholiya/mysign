import { useEffect, useRef, useState } from 'react'
import { useText } from '../i18n/LanguageContext'

interface Props {
  words: string[]
  lang: string
  onClose: () => void
}

/**
 * The words on the whole screen, to show to the other person. When the phone lies on a table
 * between two people, the words can be turned around.
 */
export function LargePhrase({ words, lang, onClose }: Props) {
  const text = useText()
  const dialog = useRef<HTMLDialogElement>(null)
  const [turned, setTurned] = useState(false)
  const phrase = words.join(' ')

  useEffect(() => dialog.current?.showModal(), [])

  // The longest word must fit in the width, and all words together in the height.
  const longest = Math.max(...words.flatMap((word) => word.split(' ')).map((word) => word.length))
  const size = `clamp(2rem, min(${Math.floor(140 / Math.max(longest, 4))}vw, ${Math.floor(
    420 / Math.sqrt(phrase.length + 20),
  )}vmin), 20rem)`

  return (
    <dialog ref={dialog} className="large" aria-label={text.talk.showLarge} onClose={onClose}>
      <p className="large__words" data-turned={turned} lang={lang} style={{ fontSize: size }}>
        {phrase}
      </p>
      <div className="large__actions">
        <button className="button button--plain" onClick={() => setTurned(!turned)} aria-pressed={turned}>
          {text.talk.turnAround}
        </button>
        <button className="button button--plain" onClick={() => dialog.current?.close()}>
          {text.talk.close}
        </button>
      </div>
    </dialog>
  )
}
