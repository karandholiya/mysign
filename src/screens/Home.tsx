import { useText } from '../i18n/LanguageContext'

export function Home() {
  const text = useText()
  return (
    <main className="home">
      <h1>{text.tagline}</h1>
      <p className="lead">{text.intro}</p>
      <div className="home__actions">
        <button className="button button--huge" disabled>
          {text.home.teach}
          <small>{text.home.soon}</small>
        </button>
        <button className="button button--huge" disabled>
          {text.home.talk}
          <small>{text.home.soon}</small>
        </button>
      </div>
      <a className="button button--accent" href="#/camera">
        {text.home.checkCamera}
      </a>
    </main>
  )
}
