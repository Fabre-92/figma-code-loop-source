import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Theme } from '@radix-ui/themes'
// Order matters: Radix first, then our tokens (which override it).
import '@radix-ui/themes/styles.css'
import './tokens.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme accentColor="indigo" grayColor="gray" radius="medium" scaling="100%">
      <App />
    </Theme>
  </StrictMode>,
)
