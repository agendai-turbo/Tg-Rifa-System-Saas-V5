/**
 * QuotaSelector
 * Popup inline exibido ao clicar em um número disponível.
 * Permite o cliente escolher entre comprar 50% ou 100% da cota,
 * ou definir um valor customizado (abaixo de 50%).
 * 
 * Posicionamento inteligente: Detecta automaticamente se o popup
 * sairia da tela e reposiciona para ficar sempre visível.
 */

import { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { TicketQuota } from '@/types'

interface QuotaSelectorProps {
  number: number
  ticketPrice: number
  isHalfAvailable?: boolean
  onSelect: (quota: TicketQuota | 'custom', customAmount?: number) => void
  onClose: () => void
}

export function QuotaSelector({ number, ticketPrice, isHalfAvailable = false, onSelect, onClose }: QuotaSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [showCustomInput, setShowCustomInput] = useState(false)
  const [customValue, setCustomValue] = useState('')
  const customInputRef = useRef<HTMLInputElement>(null)
  const [position, setPosition] = useState({ x: 'center', y: 'top' })

  // Posicionamento inteligente - ajusta automaticamente para ficar sempre visível
  useEffect(() => {
    if (!containerRef.current) return

    const adjustPosition = () => {
      const popup = containerRef.current
      if (!popup) return

      // Encontra o elemento pai (o botão do número)
      const parent = popup.parentElement
      if (!parent) return

      const parentRect = parent.getBoundingClientRect()
      const viewport = {
        width: window.innerWidth,
        height: window.innerHeight
      }

      // Largura do popup (240px conforme CSS)
      const popupWidth = 240
      const popupHeight = 180 // Estimativa da altura
      const margin = 16

      let newX = 'center'
      let newY = 'top'

      // Calcula onde o popup ficaria se centralizado
      const centeredLeft = parentRect.left + (parentRect.width / 2) - (popupWidth / 2)
      const centeredRight = centeredLeft + popupWidth

      // Verifica horizontalmente
      if (centeredRight > viewport.width - margin) {
        // Sairia pela direita, alinha à direita
        newX = 'right'
      } else if (centeredLeft < margin) {
        // Sairia pela esquerda, alinha à esquerda
        newX = 'left'
      }

      // Verifica verticalmente
      const topPosition = parentRect.top - popupHeight - 8
      if (topPosition < margin) {
        // Não cabe em cima, coloca embaixo
        newY = 'bottom'
      }

      setPosition({ x: newX, y: newY })
    }

    // Aguarda um frame para garantir que o DOM está renderizado
    const timer = setTimeout(adjustPosition, 16)
    
    // Reajusta se a tela for redimensionada
    const handleResize = () => {
      setTimeout(adjustPosition, 16)
    }
    
    window.addEventListener('resize', handleResize)
    
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', handleResize)
    }
  }, [showCustomInput]) // Recalcula quando muda de modo (altura diferente)

  // Calcula classes CSS baseado na posição
  const getPositionClasses = () => {
    const baseClasses = "absolute z-50 w-[240px]"
    
    let positionClasses = ""
    let arrowClasses = ""

    // Posicionamento vertical
    if (position.y === 'top') {
      positionClasses += " bottom-[calc(100%+8px)]"
      arrowClasses = "absolute -bottom-[6px] w-3 h-3 border-r border-b border-white/12 bg-[#1a1a24] rotate-45"
    } else {
      positionClasses += " top-[calc(100%+8px)]"
      arrowClasses = "absolute -top-[6px] w-3 h-3 border-l border-t border-white/12 bg-[#1a1a24] rotate-45"
    }

    // Posicionamento horizontal
    if (position.x === 'center') {
      positionClasses += " left-1/2 -translate-x-1/2"
      arrowClasses += " left-1/2 -translate-x-1/2"
    } else if (position.x === 'left') {
      positionClasses += " left-0"
      arrowClasses += " left-4"
    } else { // right
      positionClasses += " right-0"
      arrowClasses += " right-4"
    }

    return {
      container: `${baseClasses} ${positionClasses} rounded-2xl border border-white/12 bg-[#1a1a24] shadow-card-hover p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150`,
      arrow: arrowClasses
    }
  }

  const classes = getPositionClasses()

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

  // Focus no input ao abrir modo customizado
  useEffect(() => {
    if (showCustomInput && customInputRef.current) {
      customInputRef.current.focus()
    }
  }, [showCustomInput])

  const price100 = ticketPrice
  const price50  = ticketPrice * 0.5
  const max50Percent = ticketPrice * 0.5

  const handleCustomSubmit = () => {
    const amount = parseFloat(customValue)
    if (isNaN(amount) || amount <= 0 || amount >= max50Percent) {
      return
    }
    onSelect('custom', amount)
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Selecionar cota do número ${String(number).padStart(2, '0')}`}
      className={classes.container}
    >
      {/* Seta */}
      <div className={classes.arrow} />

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

      {/* Modo: Seleção de cotas padrão */}
      {!showCustomInput && (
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

          <button
            onClick={() => setShowCustomInput(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl
                       bg-white/8 border border-white/15 text-foreground
                       hover:bg-white/12 hover:border-white/25
                       transition-all duration-150 text-left group"
            aria-label="Definir valor customizado"
          >
            <div>
              <p className="text-[12px] font-bold leading-tight">Definir Valor</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Abaixo de 50%</p>
            </div>
            <span className="text-[13px] text-muted-foreground shrink-0">→</span>
          </button>
        </div>
      )}

      {/* Modo: Input de valor customizado */}
      {showCustomInput && (
        <div className="space-y-2">
          <button
            onClick={() => setShowCustomInput(false)}
            className="w-full text-left text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Voltar
          </button>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-foreground block">
              Valor (máx. {formatCurrency(max50Percent)}):
            </label>
            <input
              ref={customInputRef}
              type="number"
              placeholder="Ex: 10.00"
              min="0.01"
              max={max50Percent}
              step="0.01"
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCustomSubmit()
              }}
              className="w-full px-3 py-2 rounded-lg border border-white/15 bg-white/6 text-foreground
                         placeholder-muted-foreground text-[13px]
                         focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
            />
            {customValue && (
              <p className="text-[10px] text-muted-foreground">
                ≈ {((parseFloat(customValue) / ticketPrice) * 100).toFixed(1)}% do prêmio
              </p>
            )}
          </div>

          <button
            onClick={handleCustomSubmit}
            disabled={!customValue || parseFloat(customValue) <= 0 || parseFloat(customValue) >= max50Percent}
            className="w-full px-3 py-2 rounded-lg bg-primary/20 border border-primary/30 text-primary
                       hover:bg-primary/30 hover:border-primary/50 disabled:opacity-40 disabled:cursor-not-allowed
                       transition-all duration-150 text-[12px] font-semibold"
          >
            Confirmar Valor
          </button>
        </div>
      )}
    </div>
  )
}
