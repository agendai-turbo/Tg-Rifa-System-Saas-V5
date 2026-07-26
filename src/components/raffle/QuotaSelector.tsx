/**
 * QuotaSelector
 * Popup inline exibido ao clicar em um número disponível.
 * Permite o cliente escolher entre comprar 50% ou 100% da cota.
 * 
 * Posicionamento inteligente: Detecta automaticamente se o popup
 * sairia da tela e reposiciona para ficar sempre visível.
 */

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { TicketQuota } from '@/types'

interface QuotaSelectorProps {
  number: number
  ticketPrice: number
  isHalfAvailable?: boolean
  allow50Quota?: boolean
  onSelect: (quota: TicketQuota) => void
  onClose: () => void
}

export function QuotaSelector({
  number,
  ticketPrice,
  isHalfAvailable = false,
  allow50Quota = true,
  onSelect,
  onClose
}: QuotaSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Se a venda de 50% estiver desativada pelo Admin da Tenance, seleciona 100% diretamente
  useEffect(() => {
    if (!allow50Quota) {
      onSelect(100)
    }
  }, [allow50Quota, onSelect])

  if (!allow50Quota) return null

  // Posicionamento inteligente - ajusta automaticamente para ficar sempre visível
  useEffect(() => {
    const applyPosition = (el: HTMLDivElement, x: string, y: string) => {
      if (y === 'top') {
        el.style.bottom = 'calc(100% + 8px)'
        el.style.top = ''
      } else {
        el.style.top = 'calc(100% + 8px)'
        el.style.bottom = ''
      }
      if (x === 'center') {
        el.style.left = '50%'
        el.style.transform = 'translateX(-50%)'
        el.style.right = ''
      } else if (x === 'left') {
        el.style.left = '0'
        el.style.transform = ''
        el.style.right = ''
      } else {
        el.style.right = '0'
        el.style.left = ''
        el.style.transform = ''
      }
    }

    const adjustPosition = () => {
      const popup = containerRef.current
      if (!popup) return

      const parent = popup.parentElement
      if (!parent) return

      const parentRect = parent.getBoundingClientRect()
      const viewport = { width: window.innerWidth, height: window.innerHeight }
      const popupWidth = 240
      const popupHeight = 140
      const margin = 16

      let x = 'center'
      let y = 'top'

      const centeredLeft = parentRect.left + (parentRect.width / 2) - (popupWidth / 2)
      const centeredRight = centeredLeft + popupWidth

      if (centeredRight > viewport.width - margin) {
        x = 'right'
      } else if (centeredLeft < margin) {
        x = 'left'
      }

      if (parentRect.top - popupHeight - 8 < margin) {
        y = 'bottom'
      }

      applyPosition(popup, x, y)
    }

    const timer = setTimeout(adjustPosition, 16)
    const handleResize = () => setTimeout(adjustPosition, 16)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  // Fecha ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 50)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  // Fecha com Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  const price100 = ticketPrice
  const price50  = ticketPrice * 0.5

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Selecionar cota do número ${String(number).padStart(2, '0')}`}
      className="absolute z-50 w-[240px] rounded-2xl border border-white/12 bg-[#1a1a24] shadow-card-hover p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150"
      style={{ bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)' }}
    >
      {/* Seta */}
      <div className="absolute -bottom-[6px] w-3 h-3 border-r border-b border-white/12 bg-[#1a1a24] rotate-45 left-1/2 -translate-x-1/2" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold text-foreground">
          Nº {String(number).padStart(2, '0')} — Escolha a cota
        </p>
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="p-0.5 rounded-md text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* Opções de cota */}
      <div className="flex flex-col gap-1.5">
        {!isHalfAvailable && (
          <button
            onClick={() => onSelect(100)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl
                       bg-primary/12 border border-primary/30 text-primary
                       hover:bg-primary/22 hover:border-primary/50
                       transition-all duration-150 text-left group"
            aria-label={`Comprar 100% da cota por ${formatCurrency(price100)}`}
          >
            <div>
              <p className="text-[12px] font-bold leading-tight">100% da Cota</p>
              <p className="text-[10px] text-primary/70 leading-tight">Número inteiro</p>
            </div>
            <span className="text-[13px] font-bold shrink-0">
              {formatCurrency(price100)}
            </span>
          </button>
        )}

        {allow50Quota && (
          <button
            onClick={() => onSelect(50)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl
                       bg-[#F5B92F]/10 border border-[#F5B92F]/25 text-[#F5B92F]
                       hover:bg-[#F5B92F]/20 hover:border-[#F5B92F]/45
                       transition-all duration-150 text-left group"
            aria-label={`Comprar 50% da cota por ${formatCurrency(price50)}`}
          >
            <div>
              <p className="text-[12px] font-bold leading-tight">50% da Cota</p>
              <p className="text-[10px] text-[#F5B92F]/70 leading-tight">Meia cota</p>
            </div>
            <span className="text-[13px] font-bold shrink-0">
              {formatCurrency(price50)}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}
