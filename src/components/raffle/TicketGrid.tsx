import { useState, useCallback, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { QuotaSelector } from './QuotaSelector'
import { useSettingsContext } from '@/context/SettingsContext'
import type { Ticket, TicketQuota } from '@/types'

interface TicketGridProps {
  tickets: Ticket[]
  selectedNumbers: number[]
  /** Mapa número → cota selecionada */
  quotaMap?: Record<number, TicketQuota>
  ticketPrice?: number
  onToggle: (number: number) => void
  /** Chamado quando o usuário escolhe uma cota para um número */
  onSelectQuota?: (number: number, quota: TicketQuota) => void
}

export function TicketGrid({
  tickets,
  selectedNumbers,
  quotaMap = {},
  ticketPrice = 0,
  onToggle,
  onSelectQuota,
}: TicketGridProps) {
  const { settings } = useSettingsContext()
  const allow50Quota = settings.allow_50_quota ?? true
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

      // Se a venda de 50% for permitida, abre o popup de escolha
      if (allow50Quota && onSelectQuota && ticketPrice > 0) {
        setPopupNumber((prev) => (prev === ticket.number ? null : ticket.number))
        return
      }

      // Se 50% estiver desativado (allow50Quota = false): seleciona 100% diretamente
      if (onSelectQuota) {
        onSelectQuota(ticket.number, 100)
      } else {
        onToggle(ticket.number)
      }
    },
    [selectedNumbers, onToggle, onSelectQuota, ticketPrice, allow50Quota]
  )

  const handleQuotaSelect = useCallback(
    (number: number, quota: TicketQuota) => {
      onSelectQuota?.(number, quota)
      setPopupNumber(null)
    },
    [onSelectQuota]
  )

  // ── Agrupa tickets por número e calcula o estado efetivo ──────────────────
  // Um número pode ter até 2 registros quando há meia cota.
  // Estado efetivo:
  //   - Qualquer slot quota=100 & available → 'available' (inteiro disponível)
  //   - Um slot quota=50 & available (par ainda disponível) → 'half' (meia disponível)
  //   - Todos os slots confirmed/pending → usa o status do slot principal
  const uniqueNumbers = useMemo(() => {
    const byNumber = new Map<number, Ticket[]>()
    for (const t of tickets) {
      const arr = byNumber.get(t.number) ?? []
      arr.push(t)
      byNumber.set(t.number, arr)
    }

    return Array.from(byNumber.entries())
      .sort(([a], [b]) => a - b)
      .map(([number, slots]) => {
        // Slot de referência (para id, etc.)
        const primarySlot = slots[0]

        const has100Available = slots.some(s => s.quota === 100 && s.status === 'available')
        const has50Available  = slots.some(s => s.quota === 50  && s.status === 'available')

        let effectiveStatus: Ticket['status']
        let isHalfAvailable = false  // meia cota ainda disponível (a outra metade foi vendida)

        if (has100Available) {
          effectiveStatus = 'available'
        } else if (has50Available) {
          // Se qualquer slot de 50% estiver disponível, o número fica automaticamente disponível para a compra da metade restante!
          effectiveStatus = 'available'
          isHalfAvailable = true
        } else {
          effectiveStatus = primarySlot.status
        }

        return { number, id: primarySlot.id, effectiveStatus, isHalfAvailable }
      })
  }, [tickets])

  return (
    /*
     * Mobile (< 375px): 5 cols
     * Mobile normal (≥ 375px): 6 cols via CSS var
     * sm (640px+): 8 cols
     * md (768px+): 10 cols
     */
    <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
      {uniqueNumbers.map(({ number, id, effectiveStatus, isHalfAvailable }) => {
        const ticket = { number, id, status: effectiveStatus } as Ticket
        const isSelected  = selectedNumbers.includes(number)
        const quota       = quotaMap[number]
        const is50        = isSelected && quota === 50
        const isAvailable = effectiveStatus === 'available'
        const isOpen      = popupNumber === number

        return (
          <div key={id} className="relative">
            <button
              onClick={() => handleTicketClick(ticket)}
              disabled={!isAvailable}
              aria-label={`Número ${number} - ${effectiveStatus}${isSelected ? ` - ${quota ?? 100}% selecionado` : ''}${isHalfAvailable ? ' - 50% disponível' : ''}`}
              aria-pressed={isSelected}
              aria-expanded={isOpen}
              className={cn(
                'w-full aspect-square rounded-lg transition-all duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                'min-h-[44px] relative flex flex-col items-center justify-center p-0.5 leading-none',
                // Disponível (não selecionado)
                isAvailable && !isSelected &&
                  'bg-white/6 text-foreground border border-white/10 hover:bg-emerald-500/15 hover:border-emerald-500/40 cursor-pointer',
                // Selecionado 100%
                isAvailable && isSelected && !is50 &&
                  'gradient-accent text-white scale-105 shadow-button border-transparent cursor-pointer',
                // Selecionado 50% (amarelo)
                isAvailable && is50 &&
                  'bg-[#F5B92F]/20 text-[#F5B92F] border border-[#F5B92F]/50 scale-105 shadow-button cursor-pointer',
                // Pendente / Fiado
                effectiveStatus === 'pending' &&
                  'bg-[#F5B92F]/10 text-[#F5B92F] border border-[#F5B92F]/20 cursor-not-allowed opacity-80',
                // Confirmado / Vendido
                effectiveStatus === 'confirmed' &&
                  'bg-destructive/15 text-destructive border border-destructive/30 cursor-not-allowed opacity-85'
              )}
            >
              <span className="text-[12px] sm:text-[13px] font-extrabold leading-none">
                {String(number).padStart(2, '0')}
              </span>
              
              {/* Texto explicativo de status abaixo do número */}
              <span
                className={cn(
                  'text-[7.5px] xs:text-[8px] font-bold tracking-tight uppercase leading-none mt-0.5 scale-90 sm:scale-100',
                  isSelected && !is50 && 'text-white/90',
                  isSelected && is50 && 'text-[#F5B92F]',
                  !isSelected && isAvailable && 'text-emerald-400 font-extrabold drop-shadow-[0_0_4px_rgba(52,211,153,0.5)]',
                  !isAvailable && 'text-red-400 font-extrabold'
                )}
              >
                {isAvailable ? 'Disponível' : 'Vendido'}
              </span>

              {/* Badge da cota quando selecionado */}
              {isSelected && (
                <span
                  className={cn(
                    'absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[8px] font-bold flex items-center justify-center leading-none shadow-md',
                    is50
                      ? 'bg-[#F5B92F] text-black'
                      : 'bg-white text-primary'
                  )}
                >
                  {is50 ? '½' : '1'}
                </span>
              )}
              {/* Indicador de meia cota disponível (não selecionado) */}
              {!isSelected && isHalfAvailable && (
                <span
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#F5B92F] text-black text-[8px] font-bold flex items-center justify-center leading-none shadow-md"
                  title="50% disponível"
                >
                  ½
                </span>
              )}
            </button>

            {/* Popup de seleção de cota */}
            {isOpen && (
              <QuotaSelector
                number={number}
                ticketPrice={ticketPrice}
                isHalfAvailable={isHalfAvailable}
                allow50Quota={settings.allow_50_quota ?? true}
                onSelect={(quota) => handleQuotaSelect(number, quota)}
                onClose={() => setPopupNumber(null)}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
