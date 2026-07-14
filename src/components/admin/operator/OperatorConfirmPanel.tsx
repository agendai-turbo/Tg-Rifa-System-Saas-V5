/**
 * OperatorConfirmPanel
 * Passo 3 do Modo Operador: revisão final antes de confirmar a venda.
 *
 * Exibe:
 *  - Nome e WhatsApp do cliente
 *  - Números selecionados com indicação de cota (50% / 100%)
 *  - Total da venda
 *  - Botão "Voltar"
 *  - Botão "Confirmar Venda Fiada" (número confirmado, pagamento pendente)
 *  - Botão "Confirmar Venda" (número confirmado, pago na hora)
 */

import { useState } from 'react'
import { ChevronLeft, User, MessageCircle, Hash, DollarSign, CheckCircle2, Percent, Clock } from 'lucide-react'
import { Button }        from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Customer, Raffle, TicketQuota } from '@/types'

interface OperatorConfirmPanelProps {
  raffle:           Raffle
  customer:         Customer
  selectedNumbers:  number[]
  quotaMap?:        Record<number, TicketQuota>
  total:            number
  loading:          boolean
  error:            string | null
  onConfirm:        () => Promise<void>
  onConfirmCredit:  () => Promise<void>
  onBack:           () => void
}

export function OperatorConfirmPanel({
  raffle,
  customer,
  selectedNumbers,
  quotaMap = {},
  total,
  loading,
  error,
  onConfirm,
  onConfirmCredit,
  onBack,
}: OperatorConfirmPanelProps) {
  const sortedNumbers = [...selectedNumbers].sort((a, b) => a - b)
  const count50  = selectedNumbers.filter((n) => (quotaMap[n] ?? 100) === 50).length
  const count100 = selectedNumbers.filter((n) => (quotaMap[n] ?? 100) === 100).length

  // Controla qual modo o usuário "sinalizou" para adaptar o texto informativo
  const [hoverMode, setHoverMode] = useState<'normal' | 'credit' | null>(null)

  const infoIsCredit = hoverMode === 'credit'

  return (
    <div className="space-y-4">

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/6 transition-colors"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
        </button>
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Confirmar Venda</h2>
          <p className="text-[12px] text-muted-foreground">Revise os dados antes de finalizar</p>
        </div>
      </div>

      {/* ── Card resumo ── */}
      <div className="rounded-2xl border border-white/8 bg-card shadow-card divide-y divide-white/6 overflow-hidden">

        {/* Cliente */}
        <div className="p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground mb-2">Cliente</p>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-primary" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-foreground">{customer.name}</p>
              <p className="text-[12px] text-[#3DD16A] flex items-center gap-1">
                <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                {customer.whatsapp}
              </p>
            </div>
          </div>
        </div>

        {/* Rifa */}
        <div className="p-4">
          <p className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground mb-1">Rifa</p>
          <p className="text-[13px] font-medium text-foreground">{raffle.name}</p>
          <p className="text-[12px] text-muted-foreground mt-0.5">{raffle.prize}</p>
        </div>

        {/* Bilhetes */}
        <div className="p-4">
          <p className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground mb-2 flex items-center gap-1.5">
            <Hash className="w-3 h-3" strokeWidth={1.75} />
            {selectedNumbers.length} bilhete{selectedNumbers.length !== 1 ? 's' : ''}
            {count50 > 0 && (
              <span className="flex items-center gap-1 text-[#F5B92F] ml-1">
                <Percent className="w-2.5 h-2.5" strokeWidth={2} />
                {count50}× meia cota
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sortedNumbers.map((n) => {
              const is50 = (quotaMap[n] ?? 100) === 50
              return (
                <div key={n} className="relative">
                  <span
                    className={cn(
                      'inline-flex items-center justify-center w-9 h-9 rounded-lg text-[11px] font-bold shadow-button',
                      is50
                        ? 'bg-[#F5B92F]/20 text-[#F5B92F] border border-[#F5B92F]/40'
                        : 'gradient-accent text-white'
                    )}
                  >
                    {String(n).padStart(2, '0')}
                  </span>
                  <span
                    className={cn(
                      'absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[8px] font-bold flex items-center justify-center leading-none',
                      is50 ? 'bg-[#F5B92F] text-black' : 'bg-white text-primary'
                    )}
                  >
                    {is50 ? '½' : '1'}
                  </span>
                </div>
              )
            })}
          </div>
          {count50 > 0 && count100 > 0 && (
            <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded gradient-accent inline-block" /> 100%
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#F5B92F]/20 border border-[#F5B92F]/40 inline-block" /> 50%
              </span>
            </p>
          )}
        </div>

        {/* Total */}
        <div className="p-4 flex items-center justify-between">
          <span className="text-[13px] text-muted-foreground flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} />
            Total da venda
          </span>
          <span className="text-[22px] font-bold text-primary">{formatCurrency(total)}</span>
        </div>
      </div>

      {/* ── Erro ── */}
      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
          <p className="text-[12px] text-destructive">{error}</p>
        </div>
      )}

      {/* ── Info contextual ── */}
      {infoIsCredit ? (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-500/8 border border-red-500/20 px-3.5 py-3">
          <Clock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Venda fiada — o número será{' '}
            <span className="text-[#3DD16A] font-semibold">Confirmado</span>, mas o cliente
            ficará marcado com{' '}
            <span className="text-red-400 font-semibold">Pagamento Pendente</span> até efetuar o pagamento.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#3DD16A]/8 border border-[#3DD16A]/20 px-3.5 py-3">
          <CheckCircle2 className="w-4 h-4 text-[#3DD16A] shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Venda presencial — o pedido será criado como{' '}
            <span className="text-[#3DD16A] font-semibold">Confirmado</span> diretamente,
            sem etapa de pagamento PIX.
          </p>
        </div>
      )}

      {/* ── Ações ── */}
      <div className="flex flex-col gap-2">
        {/* Linha 1: Voltar + Confirmar Venda Fiada */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onBack}
            disabled={loading}
          >
            Voltar
          </Button>
          <Button
            className="flex-1 bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300"
            variant="outline"
            onClick={onConfirmCredit}
            disabled={loading}
            onMouseEnter={() => setHoverMode('credit')}
            onMouseLeave={() => setHoverMode(null)}
            onFocus={() => setHoverMode('credit')}
            onBlur={() => setHoverMode(null)}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-amber-400/40 border-t-amber-400 rounded-full animate-spin" />
                Confirmando…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4" strokeWidth={2} />
                Venda Fiada
              </span>
            )}
          </Button>
        </div>

        {/* Linha 2: Confirmar Venda (pago) */}
        <Button
          className="w-full"
          onClick={onConfirm}
          disabled={loading}
          onMouseEnter={() => setHoverMode('normal')}
          onMouseLeave={() => setHoverMode(null)}
          onFocus={() => setHoverMode('normal')}
          onBlur={() => setHoverMode(null)}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Confirmando…
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
              Confirmar Venda
            </span>
          )}
        </Button>
      </div>
    </div>
  )
}
