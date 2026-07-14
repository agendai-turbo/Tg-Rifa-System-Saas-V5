/**
 * OperatorSaleSuccess
 * Banner de sucesso exibido após uma venda ser registrada.
 * Persiste até o operador fechar ou iniciar nova venda.
 * Suporta modo "fiada" (venda com pagamento pendente).
 */

import { CheckCircle2, Clock, X } from 'lucide-react'
import { Button }                 from '@/components/ui/button'
import { formatCurrency }         from '@/lib/utils'
import type { OperatorSaleResult } from '@/hooks/useOperator'

interface OperatorSaleSuccessProps {
  sale:      OperatorSaleResult
  onDismiss: () => void
}

export function OperatorSaleSuccess({ sale, onDismiss }: OperatorSaleSuccessProps) {
  const sorted   = [...sale.numbers].sort((a, b) => a - b)
  const isCredit = sale.isCredit

  return (
    <div
      role="alert"
      className={[
        'rounded-2xl border p-4 space-y-3 animate-in slide-in-from-top-2 duration-300',
        isCredit
          ? 'border-amber-500/30 bg-amber-500/10'
          : 'border-[#3DD16A]/30 bg-[#3DD16A]/10',
      ].join(' ')}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {isCredit
            ? <Clock className="w-5 h-5 text-amber-400 shrink-0" strokeWidth={1.75} />
            : <CheckCircle2 className="w-5 h-5 text-[#3DD16A] shrink-0" strokeWidth={1.75} />
          }
          <div>
            <p className="text-[14px] font-semibold text-foreground">
              {isCredit ? 'Venda fiada registrada!' : 'Venda registrada!'}
            </p>
            {isCredit && (
              <p className="text-[11px] text-amber-400/80 mt-0.5">
                Pagamento pendente — número reservado
              </p>
            )}
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Fechar"
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Detalhes */}
      <div className="space-y-1.5 text-[12px] text-muted-foreground">
        <p>
          <span className="text-foreground font-medium">{sale.customerName}</span>
          {' · '}
          <span className={isCredit ? 'text-amber-400 font-semibold' : 'text-[#3DD16A] font-semibold'}>
            {formatCurrency(sale.total)}
          </span>
        </p>
        <div className="flex flex-wrap gap-1">
          {sorted.map((n) => (
            <span
              key={n}
              className={[
                'inline-flex items-center justify-center w-8 h-8 rounded-lg text-[11px] font-bold border',
                isCredit
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  : 'bg-[#3DD16A]/20 text-[#3DD16A] border-[#3DD16A]/30',
              ].join(' ')}
            >
              {String(n).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>

      {/* Ação */}
      <Button
        size="sm"
        variant="outline"
        className={[
          'w-full',
          isCredit
            ? 'border-amber-500/30 text-amber-400 hover:bg-amber-500/10'
            : 'border-[#3DD16A]/30 text-[#3DD16A] hover:bg-[#3DD16A]/10',
        ].join(' ')}
        onClick={onDismiss}
      >
        Nova venda
      </Button>
    </div>
  )
}
