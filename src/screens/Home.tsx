import { howManySigns } from '../i18n/howManySigns'
import { useLanguage } from '../i18n/LanguageContext'
import { useSignLanguages } from '../languages/SignLanguages'

export function Home() {
  const { text, language: shown } = useLanguage()
  const { current } = useSignLanguages()
  return (
    <main className="home">
      <h1>{text.tagline}</h1>
      <p className="lead">{text.intro}</p>
      <div className="home__main">
        <a className="button button--huge" href="#/talk">
          {text.home.talk}
          <small>{text.home.talkHelp}</small>
        </a>
        <a className="button button--huge button--plain" href="#/conversation">
          {text.home.conversation}
          <small>{text.home.conversationHelp}</small>
        </a>
      </div>
      <a className="home__language" href="#/languages">
        <span>
          <strong>{current.name[shown]}</strong>
          {howManySigns(text, current.signs.length)}
        </span>
        <span className="home__change">{text.home.change}</span>
      </a>
      <div className="home__more">
        <a className="button button--accent" href="#/camera">
          {text.home.checkCamera}
        </a>
        <a className="button button--accent" href="#/test">
          {text.home.test}
        </a>
      </div>
    </main>
  )
}
