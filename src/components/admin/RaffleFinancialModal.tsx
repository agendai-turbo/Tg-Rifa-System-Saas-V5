/**
 * RaffleFinancialModal — Controle Financeiro por Ação
 *
 * Exibe:
 *  - Total arrecadado (pedidos confirmados)
 *  - Total de números vendidos
 *  - Valor do prêmio (dedução)
 *  - Lucro ou Prejuízo líquido
 */
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useRaffleFinancial } from '@/hooks/useFinancial'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Hash,
  Trophy,
  BarChart2,
  RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Raffle } from '@/types'

// ─── helpers ─────────────────────────────────────────────────────────────────

function ProfitBadge({ isProfit, value, status }: { isProfit: boolean; value: number; status?: string }) {
  const isClosed = status === 'closed'
  const color    = isClosed ? (isProfit ? 'text-emerald-400' : 'text-red-400') : 'text-emerald-400'
  const bg       = isClosed
    ? (isProfit ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20')
    : 'bg-emerald-500/10 border-emerald-500/20'
  const Icon     = isClosed ? (isProfit ? TrendingUp : TrendingDown) : TrendingUp
  const label    = isClosed ? (isProfit ? 'Lucro Líquido' : 'Prejuízo Líquido') : 'Entradas (Ação em Andamento)'

  return (
    <div className={`rounded-2xl border p-5 text-center ${bg}`}>
      <Icon className={`w-6 h-6 mx-auto mb-2 ${color}`} strokeWidth={1.75} />
      <p className={`text-[11px] font-medium uppercase tracking-[0.05em] mb-1 ${color} opacity-80`}>
        {label}
      </p>
      <p className={`text-[32px] font-bold leading-none ${color}`}>
        {isClosed ? (isProfit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(value))}
      </p>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

interface Props {
  raffle:  Raffle
  open:    boolean
  onClose: () => void
}

export function RaffleFinancialModal({ raffle, open, onClose }: Props) {
  const { data, loading, error, refresh } = useRaffleFinancial(open ? raffle.id : null)

  const isClosed = data?.status === 'closed'

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-full mx-auto max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground text-[16px]">
            <BarChart2 className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
            Financeiro da Ação
          </DialogTitle>
          <DialogDescription>
            {raffle.name} · Sorteio: {formatDate(raffle.draw_date)}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        {!loading && data && (
          <div className="space-y-4 pt-1">

            {/* ── Cards de métricas ── */}
            <div className="grid grid-cols-2 gap-3">
              {/* Total Arrecadado */}
              <div className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <p className="text-[10px] font-medium uppercase tracking-[0.05em]">Total Apurado</p>
                </div>
                <p className="text-[22px] font-bold text-emerald-400 leading-none">
                  {formatCurrency(data.gross_revenue)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  apenas pedidos confirmados
                </p>
              </div>

              {/* Total de Números Vendidos */}
              <div className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Hash className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <p className="text-[10px] font-medium uppercase tracking-[0.05em]">Números Vendidos</p>
                </div>
                <p className="text-[22px] font-bold text-foreground leading-none">
                  {data.sold_count}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  de {data.total_numbers} disponíveis
                </p>
              </div>
            </div>

            {/* Valor do prêmio */}
            {data.prize_value !== null && data.prize_value > 0 && (
              <div className="rounded-xl border border-[#F5B92F]/20 bg-[#F5B92F]/5 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#F5B92F]">
                  <Trophy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="text-[12px] font-medium">
                    Valor do Prêmio {isClosed ? '(deduzido)' : '(deduz no encerramento)'}
                  </span>
                </div>
                <span className="text-[14px] font-bold text-[#F5B92F]">
                  {formatCurrency(data.prize_value)}
                </span>
              </div>
            )}

            {data.prize_value === null && (
              <div className="rounded-xl border border-white/6 bg-white/2 px-4 py-3 flex items-center gap-2">
                <Trophy className="w-3.5 h-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[12px] text-muted-foreground">
                  Valor do prêmio não informado — edite a ação para incluir.
                </span>
              </div>
            )}

            {/* Separador */}
            <div className="h-px bg-white/6" />

            {/* Resultado final */}
            <ProfitBadge isProfit={data.is_profit} value={data.net_profit} status={data.status} />

            {/* Detalhamento */}
            <div className="rounded-xl border border-white/6 bg-white/2 divide-y divide-white/6 text-[13px]">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-muted-foreground">Total Apurado</span>
                <span className="font-semibold text-emerald-400">{formatCurrency(data.gross_revenue)}</span>
              </div>
              {data.prize_value !== null && (
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">{isClosed ? '(-) Prêmio Deduzido' : 'Prêmio da Ação'}</span>
                  <span className="font-semibold text-[#F5B92F]">
                    {isClosed ? '- ' : ''}{formatCurrency(data.prize_value)}
                  </span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5">
                <span className={`font-semibold ${isClosed ? (data.is_profit ? 'text-emerald-400' : 'text-red-400') : 'text-emerald-400'}`}>
                  {isClosed ? (data.is_profit ? 'Lucro Líquido' : 'Prejuízo Líquido') : 'Saldo de Entradas'}
                </span>
                <span className={`font-bold ${isClosed ? (data.is_profit ? 'text-emerald-400' : 'text-red-400') : 'text-emerald-400'}`}>
                  {isClosed ? (data.is_profit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(data.net_profit))}
                </span>
              </div>
            </div>

            {/* Atualizar */}
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={refresh}
                className="gap-1.5 text-[12px]"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                Atualizar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
