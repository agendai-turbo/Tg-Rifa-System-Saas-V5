import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { SettingsProvider } from './context/SettingsContext'
import './index.css'

// ── Registro do Service Worker PWA ──────────────────────────────────────────
// autoUpdate: o SW atualiza silenciosamente em background;
// quando há nova versão, recarrega automaticamente para garantir o app fresco.
registerSW({
  onNeedRefresh() {
    // Nova versão disponível — recarrega para aplicar atualização
    window.location.reload()
  },
  onOfflineReady() {
    console.log('[PWA] App pronto para uso offline!')
  },
  onRegistered(registration) {
    if (registration) {
      console.log('[PWA] Service Worker registrado:', registration.scope)
    }
  },
  onRegisterError(error) {
    console.warn('[PWA] Falha ao registrar SW:', error)
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SettingsProvider>
        <App />
      </SettingsProvider>
    </BrowserRouter>
  </React.StrictMode>
)
