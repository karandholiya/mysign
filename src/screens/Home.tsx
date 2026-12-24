import { useText } from '../i18n/LanguageContext'
import { american } from '../languages/american'

export function Home() {
  const text = useText()
  return (
    <main className="home">
      <h1>{text.tagline}</h1>
      <p className="lead">{text.intro}</p>
      <a className="button button--huge" href="#/talk">
        {text.home.talk}
        <small>
          {text.languages.american} · {text.home.signs.replace('{count}', String(american.signs.length))}
        </small>
      </a>
      <a className="button button--huge button--plain" href="#/conversation">
        {text.home.conversation}
        <small>{text.home.conversationHelp}</small>
      </a>
      <p className="note">{text.home.next}</p>
      <a className="button button--accent" href="#/camera">
        {text.home.checkCamera}
      </a>
    </main>
  )
}
