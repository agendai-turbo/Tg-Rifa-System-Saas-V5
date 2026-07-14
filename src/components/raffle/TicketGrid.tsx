import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { QuotaSelector } from './QuotaSelector'
import type { Ticket, TicketQuota } from '@/types'

interface TicketGridProps {
  tickets: Ticket[]
  selectedNumbers: number[]
  /** Mapa número → cota selecionada */
  quotaMap?: Record<number, TicketQuota>
  ticketPrice?: number
  onToggle: (number: number) => void
  /** Chamado quando o usuário escolhe uma cota para um número */
  onSelectQuota?: (number: number, quota: TicketQuota | 'custom', customAmount?: number) => void
}

export function TicketGrid({
  tickets,
  selectedNumbers,
  quotaMap = {},
  ticketPrice = 0,
  onToggle,
  onSelectQuota,
}: TicketGridProps) {
  /** Número cujo popup de cota está aberto (null = nenhum) */
  const [popupNumber, setPopupNumber] = useState<number | null>(null)

  const handleTicketClick = useCallback(
    (ticket: Ticket) => {
      if (ticket.status !== 'available') return

      // Se o número já está selecionado, desseleciona
      if (selectedNumbers.includes(ticket.number)) {
        onToggle(ticket.number)
        setPopupNumber(null)
        return
      }

      // Se onSelectQuota está disponível (modo cota), abre o popup
      if (onSelectQuota && ticketPrice > 0) {
        setPopupNumber((prev) => (prev === ticket.number ? null : ticket.number))
        return
      }

      // Fallback: toggle simples (sem popup de cota)
      onToggle(ticket.number)
    },
    [selectedNumbers, onToggle, onSelectQuota, ticketPrice]
  )

  const handleQuotaSelect = useCallback(
    (number: number, quota: TicketQuota | 'custom', customAmount?: number) => {
      onSelectQuota?.(number, quota, customAmount)
      setPopupNumber(null)
    },
    [onSelectQuota]
  )

  return (
    /*
     * Mobile (< 375px): 5 cols
     * Mobile normal (≥ 375px): 6 cols via CSS var
     * sm (640px+): 8 cols
     * md (768px+): 10 cols
     */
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
              {/* Badge da cota quando selecionado */}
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
  )
}
