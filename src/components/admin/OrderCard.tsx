import { CheckCircle2, XCircle, MessageCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Order } from '@/types'

interface OrderCardProps {
  order: Order
  /** Chamado ao clicar em Confirmar — abre o modal de pagamento no pai */
  onConfirmClick: (id: string) => void
  onCancel: (id: string) => Promise<void>
}

const statusConfig = {
  pending:   { label: 'Pendente',   variant: 'warning'     as const, icon: Clock         },
  confirmed: { label: 'Confirmado', variant: 'success'     as const, icon: CheckCircle2  },
  canceled:  { label: 'Cancelado',  variant: 'destructive' as const, icon: XCircle       },
}

const paymentMethodLabel: Record<string, string> = {
  pix:      'PIX',
  dinheiro: 'Dinheiro',
  a_prazo:  'A Prazo',
}

export function OrderCard({ order, onConfirmClick, onCancel }: OrderCardProps) {
  const config  = statusConfig[order.status]
  const Icon    = config.icon
  const numbers = order.tickets?.map((t) => t.number).sort((a, b) => a - b) ?? []
  const whatsappLink = `https://wa.me/55${order.customer_whatsapp}`

  return (
    <div className="rounded-2xl border border-white/6 bg-card shadow-card p-4 space-y-3 hover:border-white/10 transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-[15px] text-foreground truncate">
            {order.customer_name}
          </p>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] text-[#3DD16A] flex items-center gap-1 hover:underline mt-0.5"
          >
            <MessageCircle className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            {order.customer_whatsapp}
          </a>
        </div>

        {/* Badges: Pagamento Pendente (se fiado) + status */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          {order.payment_pending && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400 whitespace-nowrap">
              Pagamento Pendente
            </span>
          )}
          <Badge variant={config.variant} className="flex items-center gap-1">
            <Icon className="w-3 h-3" strokeWidth={2} />
            {config.label}
          </Badge>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-white/6" />

      {/* Details */}
      <div className="space-y-1">
        <p className="text-[12px] text-muted-foreground break-words">
          <span className="text-foreground font-medium">Números:</span>{' '}
          {numbers.length > 0
            ? numbers.map((n) => String(n).padStart(2, '0')).join(', ')
            : '—'}
        </p>
        <p className="text-[12px] text-muted-foreground">
          <span className="text-foreground font-medium">Total:</span>{' '}
          {formatCurrency(order.total_amount)}
        </p>
        {order.payment_method && (
          <p className="text-[12px] text-muted-foreground">
            <span className="text-foreground font-medium">Pagamento:</span>{' '}
            {paymentMethodLabel[order.payment_method] ?? order.payment_method}
          </p>
        )}
        <p className="text-[12px] text-muted-foreground">
          <span className="text-foreground font-medium">Data:</span>{' '}
          {formatDate(order.created_at)}
        </p>
      </div>

      {/* Actions */}
      {order.status === 'pending' && (
        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            variant="success"
            className="flex-1"
            onClick={() => onConfirmClick(order.id)}
          >
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
            Confirmar
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="flex-1"
            onClick={() => onCancel(order.id)}
          >
            <XCircle className="w-3.5 h-3.5" strokeWidth={2} />
            Cancelar
          </Button>
        </div>
      )}
    </div>
  )
}
