import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/outfit/wght.css'
import './index.css'
import App from './App.jsx'
import { initStorage } from './storage'

// Load persisted data from native storage before the first render, since App reads it synchronously.
initStorage().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})

// Offline support for the installed web app only — the Capacitor (Android) and
// WKWebView (iOS) builds already ship their files locally.
if (import.meta.env.PROD && location.protocol === 'https:' && !window.Capacitor && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
}
