import { useState } from 'react'
import type { Verdict } from '../core/judge'
import { likelyRange } from '../core/likelyRange'
import { pickSome, scoreTest, type Attempt, type Count } from '../core/testScore'
import { useLanguage } from '../i18n/LanguageContext'
import { useSignLanguages } from '../languages/SignLanguages'
import type { Sign, SignLanguage } from '../languages/types'
import type { Guess } from '../recognition/recogniser'
import { saveFile } from '../saveFile'
import { SignCamera } from '../signer/SignCamera'

const SIGNS = 10
const MOVEMENTS = 5

export function TestPage() {
  const { text, language: shown } = useLanguage()
  const { current } = useSignLanguages()
  return (
    <main className="talk">
      <h1 className="talk__title">{text.test.title}</h1>
      <p className="lead">{text.test.intro.replace('{name}', current.name[shown])}</p>
      <Test key={current.id} language={current} />
    </main>
  )
}

function Test({ language }: { language: SignLanguage }) {
  const { text } = useLanguage()
  const words = text.test
  const [todo, setTodo] = useState<Sign[]>(() => pickSome(language.signs, SIGNS))
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [step, setStep] = useState<'signs' | 'movements' | 'done'>('signs')
  const wanted = todo[0]
  const movements = attempts.filter((attempt) => attempt.wanted === null).length

  /** Continues with these signs, or with the movements when there are none left. */
  const next = (signs: Sign[]) => {
    setTodo(signs)
    if (signs.length === 0) setStep('movements')
  }
  /** Another sign instead of this one, for signs that the person does not know. */
  const skip = () => {
    const used = new Set([...todo.map(({ text }) => text), ...attempts.map(({ wanted }) => wanted)])
    const [other] = pickSome(language.signs.filter((sign) => !used.has(sign.text)), 1)
    next(other ? [other, ...todo.slice(1)] : todo.slice(1))
  }
  const onSign = (verdict: Verdict<Guess>) => {
    if (step === 'done') return
    const attempt: Attempt = {
      wanted: step === 'signs' ? wanted!.text : null,
      spoke: verdict.sure,
      answers: (verdict.sure ? [verdict.guess] : verdict.choices).map(({ sign }) => sign.text),
    }
    setAttempts((old) => [...old, attempt])
    if (step === 'signs') next(todo.slice(1))
    else if (movements + 1 >= MOVEMENTS) setStep('done')
  }
  const restart = () => {
    setTodo(pickSome(language.signs, SIGNS))
    setAttempts([])
    setStep('signs')
  }

  const last = attempts.at(-1)
  return (
    <>
      <div className="talk__layout">
        <SignCamera language={language} onSign={onSign} />
        <section className="board">
          {step === 'signs' && wanted && (
            <>
              <p className="question__title">
                {words.makeThisSign} ({attempts.length + 1} / {attempts.length + todo.length})
              </p>
              <p className="board__phrase" lang={language.speech}>
                <span className="board__word">{wanted.text}</span>
              </p>
            </>
          )}
          {step === 'movements' && (
            <>
              <p className="question__title">
                {words.noSign} ({movements + 1} / {MOVEMENTS})
              </p>
              <p className="board__phrase" data-length="medium">
                <span className="board__word">{words.ideas[movements % words.ideas.length]}</span>
              </p>
            </>
          )}
          {step === 'done' && <p className="board__empty">{words.done}</p>}
          <p className="test__last" role="status">
            {last && describe(last, words)}
          </p>
        </section>
        <div className="talk__actions">
          {step === 'signs' && (
            <button className="button button--plain" onClick={skip}>
              {words.skip}
            </button>
          )}
          {step !== 'done' && attempts.length > 0 && (
            <button
              className="button button--plain"
              onClick={() => setStep(step === 'signs' ? 'movements' : 'done')}
            >
              {step === 'signs' ? words.toMovements : words.stop}
            </button>
          )}
          {step === 'done' && (
            <button className="button" onClick={restart}>
              {words.again}
            </button>
          )}
        </div>
      </div>
      {attempts.length > 0 && <Results attempts={attempts} language={language} />}
    </>
  )
}

function describe({ wanted, spoke, answers }: Attempt, words: ReturnType<typeof useLanguage>['text']['test']) {
  const said = (spoke ? words.said : words.offeredWords).replace('{words}', answers.join(', '))
  if (wanted === null) return said
  return words.lastSign
    .replace('{mark}', answers.includes(wanted) ? '✓' : '✗')
    .replace('{word}', wanted)
    .replace('{answer}', said)
}

function Results({ attempts, language }: { attempts: Attempt[]; language: SignLanguage }) {
  const { text, language: shown } = useLanguage()
  const words = text.test
  const score = scoreTest(attempts)
  const percent = new Intl.NumberFormat(shown, { style: 'percent' })
  const rows = (Object.keys(score) as (keyof typeof score)[]).filter((name) => score[name].total > 0)

  const save = () => {
    const date = new Date().toISOString()
    const result = { date, language: language.id, limits: language.limits, score, attempts }
    saveFile(`mysign-test-${language.id}-${date.slice(0, 10)}.json`, JSON.stringify(result, null, 2))
  }

  const describeRange = ({ count, total }: Count) => {
    const { from, to } = likelyRange(count, total)!
    return words.range.replace('{from}', percent.format(from)).replace('{to}', percent.format(to))
  }

  return (
    <section className="results">
      <h2>{words.results}</h2>
      <table>
        <tbody>
          {rows.map((name) => (
            <tr key={name} data-name={name}>
              <th scope="row">{words.rows[name]}</th>
              <td>
                {score[name].count} {words.of} {score[name].total}
                <small>{describeRange(score[name])}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">{words.small}</p>
      <button className="button button--plain" onClick={save}>
        {words.save}
      </button>
    </section>
  )
}
