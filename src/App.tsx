import { useEffect, useState, type ReactNode } from 'react'
import { useLanguage } from './i18n/LanguageContext'
import { CameraCheck } from './screens/CameraCheck'
import { Conversation } from './screens/Conversation'
import { Home } from './screens/Home'
import { Languages } from './screens/Languages'
import { Talk } from './screens/Talk'
import { TestPage } from './screens/TestPage'

const SCREENS: Record<string, () => ReactNode> = {
  '/talk': Talk,
  '/conversation': Conversation,
  '/languages': Languages,
  '/test': TestPage,
  '/camera': CameraCheck,
}

function useRoute(): string {
  const [route, setRoute] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const update = () => {
      setRoute(location.hash.slice(1))
      scrollTo(0, 0)
    }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return route
}

export function App() {
  const { language, setLanguage, text } = useLanguage()
  const route = useRoute()
  const Screen = SCREENS[route] ?? Home
  const onHome = Screen === Home

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="#/" aria-label={`MySign – ${text.back}`}>
          <img src="./icon.svg" alt="" width="44" height="44" />
          MySign
        </a>
        <nav className="header__nav">
          {!onHome && (
            <a className="header__link" href="#/">
              ← {text.back}
            </a>
          )}
          <button
            className="header__link"
            lang={language === 'en' ? 'fr' : 'en'}
            onClick={() => setLanguage(language === 'en' ? 'fr' : 'en')}
          >
            {language === 'en' ? 'Français' : 'English'}
          </button>
        </nav>
      </header>
      <Screen />
      <footer className="footer">
        {text.limits} <a href="./licences.txt">{text.licences}</a>
      </footer>
    </div>
  )
}
