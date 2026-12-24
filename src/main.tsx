import '@fontsource-variable/atkinson-hyperlegible-next'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { SignLanguagesProvider } from './languages/SignLanguages'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('The page has no #root element')

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <SignLanguagesProvider>
        <App />
      </SignLanguagesProvider>
    </LanguageProvider>
  </StrictMode>,
)
