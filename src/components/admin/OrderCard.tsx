import { useState } from 'react'
import { CheckCircle2, XCircle, MessageCircle, Clock, AlertTriangle } from 'lucide-react'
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
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const config  = statusConfig[order.status]
  const Icon    = config.icon
  const numbers = order.tickets?.map((t) => t.number).sort((a, b) => a - b) ?? []
  const whatsappLink = `https://wa.me/55${order.customer_whatsapp}`

  const handleCancel = async () => {
    setCanceling(true)
    try {
      await onCancel(order.id)
    } finally {
      setCanceling(false)
      setShowCancelConfirm(false)
    }
  }

  return (
    <>
      <div className="rounded-xl border border-white/6 bg-card shadow-card overflow-hidden transition-all hover:border-white/12">
        {/* Header Minimizado de 1 Linha Clicável */}
        <div
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-white/3 transition-colors gap-3 select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="font-bold text-[14px] text-foreground truncate">
              {order.customer_name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {order.payment_pending && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400 whitespace-nowrap">
                Pag. Pendente
              </span>
            )}
            <Badge variant={config.variant} className="flex items-center gap-1 text-[11px] px-2 py-0.5">
              <Icon className="w-3 h-3" strokeWidth={2} />
              {config.label}
            </Badge>
          </div>
        </div>

        {/* Detalhes Expandidos ao Clicar */}
        {expanded && (
          <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/6 animate-in fade-in duration-150 bg-white/2">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] text-[#3DD16A] inline-flex items-center gap-1 hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              {order.customer_whatsapp}
            </a>

            <div className="space-y-1 text-[12px]">
              <p className="text-muted-foreground break-words">
                <span className="text-foreground font-medium">Números:</span>{' '}
                {numbers.length > 0
                  ? numbers.map((n) => String(n).padStart(2, '0')).join(', ')
                  : '—'}
              </p>
              <p className="text-muted-foreground">
                <span className="text-foreground font-medium">Total:</span>{' '}
                {formatCurrency(order.total_amount)}
              </p>
              {order.payment_method && (
                <p className="text-muted-foreground">
                  <span className="text-foreground font-medium">Pagamento:</span>{' '}
                  {paymentMethodLabel[order.payment_method] ?? order.payment_method}
                </p>
              )}
              <p className="text-muted-foreground">
                <span className="text-foreground font-medium">Data:</span>{' '}
                {formatDate(order.created_at)}
              </p>
            </div>

            {/* Ações quando pendente */}
            {order.status === 'pending' && (
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  variant="success"
                  className="flex-1 text-[12px]"
                  onClick={(e) => {
                    e.stopPropagation()
                    onConfirmClick(order.id)
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" strokeWidth={2} />
                  Confirmar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1 text-[12px]"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowCancelConfirm(true)
                  }}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" strokeWidth={2} />
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

    {/* Modal de Confirmação de Cancelamento */}
    {showCancelConfirm && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => !canceling && setShowCancelConfirm(false)}
        />
        <div className="relative bg-card border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-destructive" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-foreground">Confirmar Cancelamento</h3>
              <p className="text-[12px] text-muted-foreground">Esta ação não pode ser desfeita</p>
            </div>
          </div>
          
          <div className="space-y-2 mb-6">
            <p className="text-[13px] text-foreground">
              Cancelar o pedido de <span className="font-semibold">{order.customer_name}</span>?
            </p>
            <p className="text-[12px] text-muted-foreground">
              Os números {numbers.map((n) => String(n).padStart(2, '0')).join(', ')} voltarão a ficar disponíveis para venda.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowCancelConfirm(false)}
              disabled={canceling}
            >
              Voltar
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={handleCancel}
              disabled={canceling}
            >
              {canceling ? 'Cancelando...' : 'Confirmar'}
            </Button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
