import { useState } from 'react'
import { CheckCircle2, XCircle, MessageCircle, Clock, AlertTriangle, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTenantContext } from '@/context/TenantContext'
import { formatCurrency } from '@/lib/utils'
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

function formatDateTime(isoStr: string): string {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  const datePart = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
  const timePart = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d)
  return `${datePart} às ${timePart}`
}

export function OrderCard({ order, onConfirmClick, onCancel }: OrderCardProps) {
  const { tenantSlug } = useTenantContext()
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [canceling, setCanceling] = useState(false)

  const config  = statusConfig[order.status]
  const Icon    = config.icon
  const numbers = order.tickets?.map((t) => t.number).sort((a, b) => a - b) ?? []
  
  const cleanedWhatsapp = order.customer_whatsapp.replace(/\D/g, '')
  const whatsappUrl = `https://wa.me/55${cleanedWhatsapp}`

  const raffleSlug = (order as any)?.raffles?.slug || order.raffle_id
  const publicRaffleUrl = `/${tenantSlug ?? 'nilda'}/rifa/${raffleSlug}`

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
      <div className="rounded-2xl border border-white/10 bg-card p-5 shadow-card space-y-4 transition-all hover:border-white/20">
        {/* Header do Card: Nome do Cliente + Badge de Status */}
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/6">
          <h3 className="font-extrabold text-[17px] text-foreground tracking-tight truncate">
            {order.customer_name}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            {order.payment_pending && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-red-400 whitespace-nowrap">
                Pag. Pendente
              </span>
            )}
            <Badge variant={config.variant} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 font-semibold">
              <Icon className="w-3.5 h-3.5" strokeWidth={2} />
              {config.label}
            </Badge>
          </div>
        </div>

        {/* Linha de Botões de Ação Externa: WhatsApp + LINK da RIFA */}
        <div className="flex items-center gap-2.5">
          <Button
            asChild
            size="sm"
            className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-bold text-[12px] gap-1.5 shadow-sm px-3.5 rounded-xl h-8"
          >
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="w-4 h-4 fill-black text-[#25D366]" strokeWidth={1.5} />
              WhatsApp
            </a>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="text-[12px] font-bold gap-1.5 border-primary/30 text-primary hover:bg-primary/10 rounded-xl h-8"
          >
            <a href={publicRaffleUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
              LINK da RIFA
            </a>
          </Button>
        </div>

        {/* Detalhes do Pedido em Linhas Limpas */}
        <div className="space-y-2 pt-1 text-[14px]">
          {/* Número do WhatsApp como Linha Normal de Texto sem caixa */}
          <p className="text-muted-foreground">
            <span className="text-foreground font-medium">WhatsApp:</span>{' '}
            <span className="text-foreground font-medium">{order.customer_whatsapp}</span>
          </p>

          {/* Números em Negrito e 50% Maior */}
          <div className="flex items-baseline gap-2">
            <span className="text-muted-foreground font-medium">Números:</span>
            <span className="font-extrabold text-[20px] text-foreground tracking-wide">
              {numbers.length > 0
                ? numbers.map((n) => String(n).padStart(2, '0')).join(', ')
                : '—'}
            </span>
          </div>

          {/* Total */}
          <p className="text-muted-foreground">
            <span className="text-foreground font-medium">Total:</span>{' '}
            <span className="font-bold text-foreground">{formatCurrency(order.total_amount)}</span>
          </p>

          {/* Data com Horário */}
          <p className="text-muted-foreground">
            <span className="text-foreground font-medium">Data:</span>{' '}
            <span className="text-foreground font-medium">{formatDateTime(order.created_at)}</span>
          </p>
        </div>

        {/* Botões de Ação quando pendente */}
        {order.status === 'pending' && (
          <div className="flex gap-3 pt-3 border-t border-white/6">
            <Button
              size="default"
              variant="success"
              className="flex-1 font-bold text-[14px] shadow-lg rounded-xl h-11"
              onClick={() => onConfirmClick(order.id)}
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" strokeWidth={2.5} />
              Confirmar
            </Button>
            <Button
              size="default"
              variant="destructive"
              className="flex-1 font-bold text-[14px] shadow-lg rounded-xl h-11"
              onClick={() => setShowCancelConfirm(true)}
            >
              <XCircle className="w-4 h-4 mr-1.5" strokeWidth={2.5} />
              Cancelar
            </Button>
          </div>
        )}
      </div>

      {/* Modal de Confirmação de Cancelamento */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !canceling && setShowCancelConfirm(false)}
          />
          <div className="relative bg-card border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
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
                className="flex-1 rounded-xl"
                onClick={() => setShowCancelConfirm(false)}
                disabled={canceling}
              >
                Voltar
              </Button>
              <Button
                variant="destructive"
                className="flex-1 font-bold rounded-xl"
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
