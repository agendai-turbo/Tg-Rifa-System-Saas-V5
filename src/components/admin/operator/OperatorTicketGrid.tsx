/**
 * OperatorTicketGrid
 * Grid de bilhetes para o Modo Operador.
 * Semelhante ao TicketGrid público, mas:
 *  - Mostra o nome do cliente no ticket já vendido (ao passar o mouse / long-press)
 *  - Suporta seleção com popup de cota (50% / 100%) por número
 *  - Header com totais e ações rápidas (limpar seleção)
 *  - Agrupa tickets por número para suportar meia-cota (2 slots por número)
 */

import { useState, useCallback, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { QuotaSelector } from '@/components/raffle/QuotaSelector'
import { useSettingsContext } from '@/context/SettingsContext'
import type { Ticket, TicketQuota } from '@/types'

interface OperatorTicketGridProps {
  tickets: Ticket[]
  selectedNumbers: number[]
  quotaMap?: Record<number, TicketQuota>
  ticketPrice?: number
  onToggle: (number: number) => void
  onSetQuota?: (number: number, quota: TicketQuota) => void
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
  const { settings } = useSettingsContext()
  /** Número cujo popup de cota está aberto */
  const [popupNumber, setPopupNumber] = useState<number | null>(null)

  const allow50Quota = settings.allow_50_quota ?? true

  const handleTicketClick = useCallback(
    (ticket: Pick<Ticket, 'number' | 'status'>) => {
      if (ticket.status !== 'available') return

      // Se já está selecionado, desseleciona
      if (selectedNumbers.includes(ticket.number)) {
        onToggle(ticket.number)
        setPopupNumber(null)
        return
      }

      // Se a venda de 50% estiver permitida, abre o popup de cota
      if (allow50Quota && onSetQuota && ticketPrice > 0) {
        setPopupNumber((prev) => (prev === ticket.number ? null : ticket.number))
        return
      }

      // Se 50% estiver desativado (allow50Quota = false): seleciona 100% diretamente em 1 clique
      if (onSetQuota) {
        onSetQuota(ticket.number, 100)
      } else {
        onToggle(ticket.number)
      }
    },
    [selectedNumbers, onToggle, onSetQuota, ticketPrice, allow50Quota]
  )

  const handleQuotaSelect = useCallback(
    (number: number, quota: TicketQuota) => {
      onSetQuota?.(number, quota)
      setPopupNumber(null)
    },
    [onSetQuota]
  )

  // ── Agrupa tickets por número e calcula estado efetivo ────────────────────
  // Um número pode ter até 2 registros quando há meia cota:
  //   quota=50 & pending  (primeira metade vendida)
  //   quota=50 & available (segunda metade disponível)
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
        const primarySlot = slots[0]
        const has100Available = slots.some(s => s.quota === 100 && s.status === 'available')
        const has50Available  = slots.some(s => s.quota === 50  && s.status === 'available')

        let effectiveStatus: Ticket['status']
        let isHalfAvailable = false

        if (has100Available) {
          effectiveStatus = 'available'
        } else if (has50Available) {
          // Se qualquer slot de 50% estiver available, o número está automaticamente DISPONÍVEL para venda da metade restante!
          effectiveStatus = 'available'
          isHalfAvailable = true
        } else {
          // Todas as cotas vendidas/confirmadas ou pendentes
          effectiveStatus = primarySlot.status
        }

        return { number, primarySlot, effectiveStatus, isHalfAvailable }
      })
  }, [tickets])

  // ── Derivados de contagem (baseados nos tickets brutos) ───────────────────
  // Para os mini-stats, conta por número único
  const uniqueByNumber = useMemo(() => {
    const seen = new Set<number>()
    let available = 0, pending = 0, confirmed = 0
    for (const { effectiveStatus } of uniqueNumbers) {
      if (effectiveStatus === 'available') available++
      else if (effectiveStatus === 'pending') pending++
      else if (effectiveStatus === 'confirmed') confirmed++
      seen.add(seen.size) // just tracking
    }
    return { available, pending, confirmed }
  }, [uniqueNumbers])

  const hasSelection = selectedNumbers.length > 0

  return (
    <div className="space-y-3">
      {/* ── Mini-stats ── */}
      <div className="flex flex-wrap gap-2 text-[12px]">
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/8 text-foreground">
          <span className="w-2 h-2 rounded-full bg-white/30 inline-block" />
          {uniqueByNumber.available} livres
        </span>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5B92F]/10 border border-[#F5B92F]/20 text-[#F5B92F]">
          <span className="w-2 h-2 rounded-full bg-[#F5B92F] inline-block" />
          {uniqueByNumber.pending} pendentes
        </span>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
          <span className="w-2 h-2 rounded-full bg-destructive inline-block" />
          {uniqueByNumber.confirmed} vendidos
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
        {uniqueNumbers.map(({ number, primarySlot, effectiveStatus, isHalfAvailable }) => {
          const isSelected = selectedNumbers.includes(number)
          const quota = quotaMap[number]
          const is50 = isSelected && quota === 50
          const isAvailable = effectiveStatus === 'available'
          const isOpen = popupNumber === number

          return (
            <div key={primarySlot.id} className="relative">
              <button
                onClick={() => handleTicketClick({ number, status: effectiveStatus })}
                disabled={!isAvailable}
                aria-label={`Número ${number} - ${effectiveStatus}${isSelected ? ` - ${quota ?? 100}% selecionado` : ''}${isHalfAvailable ? ' - 50% disponível' : ''}`}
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
                  effectiveStatus === 'pending' &&
                  'bg-[#F5B92F]/10 text-[#F5B92F] border border-[#F5B92F]/20 cursor-not-allowed opacity-80',
                  // Confirmado
                  effectiveStatus === 'confirmed' &&
                  'bg-destructive/10 text-destructive border border-destructive/20 cursor-not-allowed opacity-70'
                )}
              >
                {String(number).padStart(2, '0')}
                {/* Badge de cota quando selecionado */}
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
                {/* Indicador de meia cota disponível (não selecionado) */}
                {!isSelected && isHalfAvailable && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#F5B92F] text-black text-[8px] font-bold flex items-center justify-center leading-none"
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
    </div>
  )
}
