import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { en, type Text } from './en'
import { fr } from './fr'

export type Language = 'en' | 'fr'

const STORAGE_KEY = 'mysign.language'

const LanguageContext = createContext<{
  language: Language
  setLanguage: (language: Language) => void
  text: Text
} | null>(null)

function firstLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'en' || saved === 'fr') return saved
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage)

  useEffect(() => {
    document.documentElement.lang = language
    localStorage.setItem(STORAGE_KEY, language)
  }, [language])

  return (
    <LanguageContext value={{ language, setLanguage, text: language === 'fr' ? fr : en }}>
      {children}
    </LanguageContext>
  )
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('LanguageProvider is missing')
  return value
}

export const useText = () => useLanguage().text
