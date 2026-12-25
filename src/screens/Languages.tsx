import { useMemo, useState, type ChangeEvent } from 'react'
import { lookAlikeSigns } from '../core/lookAlikeSigns'
import { search } from '../core/search'
import { waysToSign } from '../core/waysToSign'
import { howManySigns } from '../i18n/howManySigns'
import { useLanguage } from '../i18n/LanguageContext'
import { writePack, type PackLanguage } from '../languages/pack'
import { useSignLanguages } from '../languages/SignLanguages'
import type { SignLanguage } from '../languages/types'
import { saveFile } from '../saveFile'

export function Languages() {
  const { text, language: shown } = useLanguage()
  const { all, added, current, choose, remove } = useSignLanguages()
  const words = text.languages
  const percent = new Intl.NumberFormat(shown, { style: 'percent' })

  return (
    <main className="languages">
      <h1 className="talk__title">{words.title}</h1>
      <ul className="cards">
        {all.map((language) => (
          <li key={language.id} className="card" data-current={language === current}>
            <h2>{language.name[shown]}</h2>
            <p>{howManySigns(text, language.signs.length)}</p>
            {language.tested && (
              <p>
                {words.tested
                  .replace('{right}', percent.format(language.tested.right))
                  .replace('{top3}', percent.format(language.tested.top3))}
              </p>
            )}
            <p className="card__credit" lang="en">{language.credit}</p>
            <div className="card__actions">
              <button
                className="button"
                aria-pressed={language === current}
                disabled={language === current}
                onClick={() => choose(language.id)}
              >
                {language === current ? words.inUse : words.use}
              </button>
              {isPack(language) && (
                <button className="link" onClick={() => saveFile(`${language.id}.mysign`, writePack(language))}>
                  {words.saveAsFile}
                </button>
              )}
              {added.includes(language.id) && (
                <button className="link" onClick={() => void remove(language.id)}>
                  {words.remove}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <AddPack />
      <SignList key={current.id} language={current} />
    </main>
  )
}

/** For every sign: the word that it is easily mixed up with. */
function twinsOf({ signs, layer, twins }: SignLanguage): (string | undefined)[] {
  if (!layer) return signs.map(({ text }) => twins?.[text])
  return lookAlikeSigns(layer).map((twin) => (twin === null ? undefined : signs[twin]!.text))
}

const isPack = (language: SignLanguage): language is PackLanguage => language.layer !== null

function AddPack() {
  const { text, language: shown } = useLanguage()
  const { add, choose } = useSignLanguages()
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null)
  const words = text.languages

  const open = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0]
    if (!file) return
    try {
      const language = await add(file)
      choose(language.id)
      setMessage({ good: true, text: words.addedPack.replace('{name}', language.name[shown]) })
    } catch (error) {
      console.error(error)
      const included = error instanceof Error && error.message === 'already-included'
      setMessage({ good: false, text: included ? words.alreadyIncluded : words.notAPack })
    } finally {
      target.value = '' // so that the same file can be chosen again
    }
  }

  return (
    <section className="add-pack">
      <h2>{words.add}</h2>
      <p>{words.addHelp}</p>
      <label className="button button--plain">
        {words.chooseFile}
        <input type="file" accept=".mysign" onChange={(event) => void open(event)} />
      </label>
      {message && (
        <p className={message.good ? 'good' : 'alert'} role={message.good ? 'status' : 'alert'}>
          {message.text}
        </p>
      )}
    </section>
  )
}

function SignList({ language }: { language: SignLanguage }) {
  const { text, language: shown } = useLanguage()
  const [typed, setTyped] = useState('')
  const words = useMemo(() => language.signs.map((sign) => sign.text), [language])
  const twins = useMemo(() => twinsOf(language), [language])
  const ways = useMemo(() => language.layer && waysToSign(language.layer.belongsTo), [language])
  const found = search(words, typed, language.speech)

  return (
    <section className="sign-list">
      <h2>{text.languages.signsOf.replace('{name}', language.name[shown])}</h2>
      <label>
        {text.languages.search}
        <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} />
      </label>
      <p role="status" className="note">
        {found.length === 0
          ? text.languages.noneFound
          : howManySigns(text, found.length)}
      </p>
      {twins.some(Boolean) && <p className="note">{text.languages.looksLikeHelp}</p>}
      <ul lang={language.speech}>
        {found.map((word) => {
          const index = words.indexOf(word)
          const twin = twins[index]
          const count = ways?.[index] ?? 1
          return (
            <li key={word}>
              {word}
              {count > 1 && (
                <small lang={shown}>{text.languages.ways.replace('{count}', String(count))}</small>
              )}
              {twin && (
                <small lang={shown}>
                  {text.languages.looksLike} <span lang={language.speech}>{twin}</span>
                </small>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
