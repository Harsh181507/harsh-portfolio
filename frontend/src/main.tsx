import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/aubrey/latin-400.css'
import '@fontsource/lacquer/latin-400.css'
import './index.css'
import { App } from './App'
import { watchScreen } from './lib/screen'

watchScreen()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
