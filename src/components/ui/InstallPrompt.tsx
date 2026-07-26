/**
 * InstallPrompt — Banner flutuante de "Adicionar à tela inicial"
 * Aparece para usuários mobile que ainda não instalaram o PWA.
 * Funciona tanto no Android (evento beforeinstallprompt) quanto
 * exibe instruções manuais para iOS/Safari.
 */

import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { X, Download, Smartphone } from 'lucide-react'
import { Button } from './button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISSED_KEY = 'pwa-install-dismissed'
const DISMISSED_EXPIRY_DAYS = 7

function isDismissedRecently(): boolean {
  const raw = localStorage.getItem(DISMISSED_KEY)
  if (!raw) return false
  const ts = Number(raw)
  const diff = Date.now() - ts
  return diff < DISMISSED_EXPIRY_DAYS * 24 * 60 * 60 * 1000
}

function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

function isInStandaloneMode(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in window.navigator && (window.navigator as { standalone?: boolean }).standalone === true)
  )
}

export function InstallPrompt() {
  const { user, loading } = useAuth()
  const location = useLocation()

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIOSHint, setShowIOSHint] = useState(false)
  const [visible, setVisible] = useState(false)

  const isAdminRoute = location.pathname.includes('/admin') || location.pathname.includes('/superadmin')

  useEffect(() => {
    // REGRA 1: Apresentar APENAS para usuário cadastrado/logado na área de dashboard/admin
    // Não mostrar em páginas públicas (/) ou de rifa pública (/rifa/:id)
    if (loading || !user || !isAdminRoute) {
      setVisible(false)
      return
    }

    // Não mostrar se já está instalado ou foi dispensado recentemente
    if (isInStandaloneMode() || isDismissedRecently()) return

    if (isIOS()) {
      // iOS não tem beforeinstallprompt — mostramos dica manual
      setShowIOSHint(true)
      setVisible(true)
      return
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setVisible(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [user, loading, isAdminRoute])


  const handleInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const result = await deferredPrompt.userChoice
    if (result.outcome === 'accepted') {
      setVisible(false)
    }
    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="banner"
      aria-label="Instalar aplicativo"
      className="fixed bottom-0 left-0 right-0 z-50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:bottom-4 md:left-auto md:right-4 md:max-w-sm animate-in slide-in-from-bottom-4 duration-300"
    >
      <div className="rounded-2xl border border-white/10 bg-card shadow-card-hover backdrop-blur-md overflow-hidden">
        {/* Top accent bar */}
        <div className="h-1 gradient-accent" />

        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shadow-button shrink-0">
                <Smartphone className="w-5 h-5 text-white" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-semibold text-[14px] text-foreground leading-tight">
                  Instalar Rifa Online
                </p>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  Acesse mais rápido, funciona offline
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              aria-label="Fechar"
              className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-white/6 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {showIOSHint ? (
            /* iOS — instrução manual */
            <div className="rounded-xl bg-white/4 border border-white/8 p-3 space-y-1.5">
              <p className="text-[12px] text-foreground font-medium">
                Como instalar no iPhone / iPad:
              </p>
              <ol className="text-[12px] text-muted-foreground space-y-1 pl-3 list-decimal">
                <li>Toque no botão <strong className="text-foreground">Compartilhar</strong> (⬆️) no Safari</li>
                <li>Selecione <strong className="text-foreground">&quot;Adicionar à Tela de Início&quot;</strong></li>
                <li>Toque em <strong className="text-foreground">Adicionar</strong></li>
              </ol>
            </div>
          ) : (
            /* Android / Chrome — prompt nativo */
            <Button
              onClick={handleInstall}
              className="w-full"
              size="sm"
            >
              <Download className="w-4 h-4" strokeWidth={1.75} />
              Adicionar à tela inicial
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
