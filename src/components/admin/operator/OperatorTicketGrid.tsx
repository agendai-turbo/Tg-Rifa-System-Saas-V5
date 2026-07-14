/**
 * OperatorTicketGrid
 * Grid de bilhetes para o Modo Operador.
 * Semelhante ao TicketGrid público, mas:
 *  - Mostra o nome do cliente no ticket já vendido (ao passar o mouse / long-press)
 *  - Suporta seleção com popup de cota (50% / 100%) por número
 *  - Header com totais e ações rápidas (limpar seleção)
 */

import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { QuotaSelector } from '@/components/raffle/QuotaSelector'
import type { Ticket, TicketQuota } from '@/types'

interface OperatorTicketGridProps {
  tickets: Ticket[]
  selectedNumbers: number[]
  quotaMap?: Record<number, TicketQuota>
  ticketPrice?: number
  onToggle: (number: number) => void
  onSetQuota?: (number: number, quota: TicketQuota | 'custom', customAmount?: number) => void
  onClearSelection: () => void
}

export function OperatorTicketGrid({
  tickets,
  selectedNumbers,
  quotaMap = {},
  ticketPrice = 0,
  onToggle,
  onSetQuota,
  onClearSelection,
}: OperatorTicketGridProps) {
  const available  = tickets.filter((t) => t.status === 'available').length
  const pending    = tickets.filter((t) => t.status === 'pending').length
  const confirmed  = tickets.filter((t) => t.status === 'confirmed').length
  const hasSelection = selectedNumbers.length > 0

  /** Número cujo popup de cota está aberto */
  const [popupNumber, setPopupNumber] = useState<number | null>(null)

  const handleTicketClick = useCallback(
    (ticket: Ticket) => {
      if (ticket.status !== 'available') return

      // Se já está selecionado, desseleciona
      if (selectedNumbers.includes(ticket.number)) {
        onToggle(ticket.number)
        setPopupNumber(null)
        return
      }

      // Abre o popup de cota
      if (onSetQuota && ticketPrice > 0) {
        setPopupNumber((prev) => (prev === ticket.number ? null : ticket.number))
        return
      }

      // Fallback sem popup
      onToggle(ticket.number)
    },
    [selectedNumbers, onToggle, onSetQuota, ticketPrice]
  )

  const handleQuotaSelect = useCallback(
    (number: number, quota: TicketQuota | 'custom', customAmount?: number) => {
      onSetQuota?.(number, quota, customAmount)
      setPopupNumber(null)
    },
    [onSetQuota]
  )

  return (
    <div className="space-y-3">
      {/* ── Mini-stats ── */}
      <div className="flex flex-wrap gap-2 text-[12px]">
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/8 text-foreground">
          <span className="w-2 h-2 rounded-full bg-white/30 inline-block" />
          {available} livres
        </span>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5B92F]/10 border border-[#F5B92F]/20 text-[#F5B92F]">
          <span className="w-2 h-2 rounded-full bg-[#F5B92F] inline-block" />
          {pending} pendentes
        </span>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
          <span className="w-2 h-2 rounded-full bg-destructive inline-block" />
          {confirmed} vendidos
        </span>

        {hasSelection && (
          <button
            onClick={onClearSelection}
            className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[12px] hover:bg-primary/20 transition-colors"
          >
            ✕ Limpar ({selectedNumbers.length})
          </button>
        )}
      </div>

      {/* ── Grid ── */}
      <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
        {tickets.map((ticket) => {
          const isSelected  = selectedNumbers.includes(ticket.number)
          const quota       = quotaMap[ticket.number]
          const is50        = isSelected && quota === 50
          const isAvailable = ticket.status === 'available'
          const isOpen      = popupNumber === ticket.number

          return (
            <div key={ticket.id} className="relative">
              <button
                onClick={() => handleTicketClick(ticket)}
                disabled={!isAvailable}
                aria-label={`Número ${ticket.number} - ${ticket.status}${isSelected ? ` - ${quota ?? 100}% selecionado` : ''}`}
                aria-pressed={isSelected}
                aria-expanded={isOpen}
                className={cn(
                  'w-full aspect-square rounded-lg text-[11px] font-bold transition-all duration-150',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  'min-h-[40px] relative',
                  // Disponível (não selecionado)
                  isAvailable && !isSelected &&
                    'bg-white/6 text-foreground border border-white/10 hover:bg-primary/15 hover:border-primary/30 hover:text-primary cursor-pointer',
                  // Selecionado 100%
                  isAvailable && isSelected && !is50 &&
                    'gradient-accent text-white scale-105 shadow-button border-transparent cursor-pointer',
                  // Selecionado 50% (amarelo)
                  isAvailable && is50 &&
                    'bg-[#F5B92F]/20 text-[#F5B92F] border border-[#F5B92F]/50 scale-105 shadow-button cursor-pointer',
                  // Pendente
                  ticket.status === 'pending' &&
                    'bg-[#F5B92F]/10 text-[#F5B92F] border border-[#F5B92F]/20 cursor-not-allowed opacity-80',
                  // Confirmado
                  ticket.status === 'confirmed' &&
                    'bg-destructive/10 text-destructive border border-destructive/20 cursor-not-allowed opacity-70'
                )}
              >
                {String(ticket.number).padStart(2, '0')}
                {/* Badge de cota */}
                {isSelected && (
                  <span
                    className={cn(
                      'absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[8px] font-bold flex items-center justify-center leading-none',
                      is50
                        ? 'bg-[#F5B92F] text-black'
                        : 'bg-white text-primary'
                    )}
                  >
                    {is50 ? '½' : '1'}
                  </span>
                )}
              </button>

              {/* Popup de seleção de cota */}
              {isOpen && (
                <QuotaSelector
                  number={ticket.number}
                  ticketPrice={ticketPrice}
                  onSelect={(quota, customAmount) => handleQuotaSelect(ticket.number, quota, customAmount)}
                  onClose={() => setPopupNumber(null)}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
