import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/amiri/arabic-400.css'
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import './styles.css'
import App from './App.jsx'
import { I18nProvider } from './i18n.jsx'

// Drop only the retired interface's preferences, before the data-on-this-device page reads them.
for (const key of ['jl.mode', 'jl.slang', 'jl.voice']) localStorage.removeItem(key)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)
