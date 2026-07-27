import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { TenantProvider } from './context/TenantContext'
import { SettingsProvider } from './context/SettingsContext'
import { initThemeFromStorage } from './hooks/useTheme'
import './index.css'

// ── Aplica o tema salvo ANTES do primeiro render do React ───────────────────
// Evita o "flash laranja" enquanto o Supabase carrega as settings.
initThemeFromStorage()

// ── Registro do Service Worker PWA ──────────────────────────────────────────
// autoUpdate: o SW atualiza silenciosamente em background;
// quando há nova versão, recarrega automaticamente para garantir o app fresco.
registerSW({
  onNeedRefresh() {
    window.location.reload()
  },
  onOfflineReady() {
    console.log('[PWA] App pronto para uso offline!')
  },
  onRegistered(registration) {
    if (registration) {
      console.log('[PWA] Service Worker registrado:', registration.scope)

      // Checa atualizações a cada 30 minutos
      setInterval(() => {
        registration.update().catch(() => {})
      }, 30 * 60 * 1000)

      // Checa atualizações quando a janela/PWA ganha foco (ao abrir o app no celular)
      window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {})
        }
      })
    }
  },
  onRegisterError(error) {
    console.warn('[PWA] Falha ao registrar SW:', error)
  },
})


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <TenantProvider>
        <SettingsProvider>
          <App />
        </SettingsProvider>
      </TenantProvider>
    </BrowserRouter>
  </React.StrictMode>
)
