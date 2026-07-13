/**
 * OperatorSaleSuccess
 * Banner de sucesso exibido após uma venda ser registrada.
 * Persiste até o operador fechar ou iniciar nova venda.
 */

import { CheckCircle2, X } from 'lucide-react'
import { Button }          from '@/components/ui/button'
import { formatCurrency }  from '@/lib/utils'
import type { OperatorSaleResult } from '@/hooks/useOperator'

interface OperatorSaleSuccessProps {
  sale:     OperatorSaleResult
  onDismiss: () => void
}

export function OperatorSaleSuccess({ sale, onDismiss }: OperatorSaleSuccessProps) {
  const sorted = [...sale.numbers].sort((a, b) => a - b)

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#3DD16A]/30 bg-[#3DD16A]/10 p-4 space-y-3 animate-in slide-in-from-top-2 duration-300"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#3DD16A] shrink-0" strokeWidth={1.75} />
          <p className="text-[14px] font-semibold text-foreground">Venda registrada!</p>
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
          <span className="text-[#3DD16A] font-semibold">{formatCurrency(sale.total)}</span>
        </p>
        <div className="flex flex-wrap gap-1">
          {sorted.map((n) => (
            <span
              key={n}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#3DD16A]/20 text-[#3DD16A] text-[11px] font-bold border border-[#3DD16A]/30"
            >
              {String(n).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>

      {/* Ação */}
      <Button size="sm" variant="outline" className="w-full border-[#3DD16A]/30 text-[#3DD16A] hover:bg-[#3DD16A]/10" onClick={onDismiss}>
        Nova venda
      </Button>
    </div>
  )
}
