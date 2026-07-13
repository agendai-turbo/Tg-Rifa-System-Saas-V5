/**
 * RaffleHistoryModal
 * Modal de histórico completo de uma ação encerrada.
 *
 * Exibe:
 *  1. Número(s) premiado(s) no sorteio
 *  2. Card do ganhador (ou "A Casa Ganhou" se sem ganhador)
 *  3. Resumo geral + lista de compradores/números
 *  4. Alerta de clientes que não pagaram (status pending)
 */

import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge }  from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Trophy,
  Calendar,
  Hash,
  DollarSign,
  AlertTriangle,
  MessageCircle,
  CheckCircle2,
  Clock,
  Home,
  Users,
  Ticket,
} from 'lucide-react'
import { drawService }   from '@/services/drawService'
import { orderService }  from '@/services/orderService'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Raffle, Order, DrawNumber } from '@/types'

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}

function whatsappLink(phone: string, name: string) {
  const cleaned = phone.replace(/\D/g, '')
  const msg = encodeURIComponent(`Olá ${name}! Entrando em contato sobre o resultado da ação.`)
  return `https://wa.me/${cleaned}?text=${msg}`
}

// ─── WinnerCard ──────────────────────────────────────────────────────────────

interface WinnerInfo {
  customer_name: string
  customer_whatsapp: string
  order_id: string
  ticket_numbers: number[]
}

function WinnerCard({
  drawnNumber,
  winner,
}: {
  drawnNumber: number
  winner: WinnerInfo | null
}) {
  if (!winner) {
    return (
      <div className="rounded-2xl border border-white/10 bg-card overflow-hidden">
        {/* header */}
        <div className="flex items-center gap-2.5 px-4 py-3 bg-white/4 border-b border-white/6">
          <div className="w-7 h-7 rounded-lg bg-muted/20 flex items-center justify-center shrink-0">
            <Home className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-foreground">
              Número sorteado:{' '}
              <span className="text-primary font-bold">
                {String(drawnNumber).padStart(2, '0')}
              </span>
            </p>
            <p className="text-[10px] text-muted-foreground">Sem bilhete confirmado ou reservado</p>
          </div>
        </div>
        <div className="px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/6 flex items-center justify-center shrink-0">
            <Home className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[15px] font-bold text-foreground">A Casa Ganhou</p>
            <p className="text-[11px] text-muted-foreground">
              Nenhum comprador estava associado ao número premiado.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-primary/25 bg-card overflow-hidden">
      {/* header gradient */}
      <div className="gradient-accent px-4 py-2.5 flex items-center gap-2">
        <Trophy className="w-4 h-4 text-white" strokeWidth={1.75} />
        <span className="text-[13px] font-bold text-white">
          Número{' '}
          <span className="underline underline-offset-2">
            {String(drawnNumber).padStart(2, '0')}
          </span>{' '}
          — Ganhador
        </span>
      </div>

      <div className="p-4 space-y-3">
        {/* dados do cliente */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-primary" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-foreground truncate">{winner.customer_name}</p>
            <p className="text-[12px] text-[#3DD16A]">{winner.customer_whatsapp}</p>
          </div>
          <a
            href={whatsappLink(winner.customer_whatsapp, winner.customer_name)}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto shrink-0"
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2 text-[11px] border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
            >
              <MessageCircle className="w-3 h-3 mr-1" strokeWidth={1.75} />
              WhatsApp
            </Button>
          </a>
        </div>

        {/* todos os números do ganhador */}
        {winner.ticket_numbers.length > 0 && (
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">
              Todos os números do ganhador
            </p>
            <div className="flex flex-wrap gap-1">
              {winner.ticket_numbers.map((n) => (
                <span
                  key={n}
                  className="inline-flex items-center justify-center rounded-md px-2 py-0.5
                             text-[12px] font-bold leading-tight
                             gradient-accent text-white shadow-button"
                >
                  {String(n).padStart(2, '0')}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

interface Props {
  raffle:  Raffle
  open:    boolean
  onClose: () => void
}

export function RaffleHistoryModal({ raffle, open, onClose }: Props) {
  const [draws,  setDraws]  = useState<DrawNumber[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  // mapa: número sorteado → info do ganhador (ou null = casa ganhou)
  const [winnerMap, setWinnerMap] = useState<Map<number, WinnerInfo | null>>(new Map())

  useEffect(() => {
    if (!open) return
    setLoading(true)

    Promise.all([
      drawService.getByRaffle(raffle.id),
      orderService.getAll(raffle.id),
    ]).then(async ([drawData, orderData]) => {
      setDraws(drawData)
      setOrders(orderData)

      // Para cada número sorteado, busca o ganhador
      const map = new Map<number, WinnerInfo | null>()
      await Promise.all(
        drawData.map(async (d) => {
          try {
            const res = await drawService.registerAndFind(raffle.id, d.number)
            map.set(d.number, res.winner)
          } catch {
            map.set(d.number, null)
          }
        })
      )
      setWinnerMap(map)
    }).catch(console.error).finally(() => setLoading(false))
  }, [open, raffle.id])

  // ── Dados derivados ──────────────────────────────────────────────────────────
  const activeOrders    = orders.filter((o) => o.status !== 'canceled')
  const confirmedOrders = orders.filter((o) => o.status === 'confirmed')
  const pendingOrders   = orders.filter((o) => o.status === 'pending')

  const confirmedCount = confirmedOrders.reduce(
    (sum, o) => sum + (o.tickets?.length ?? 0), 0
  )
  const pendingCount = pendingOrders.reduce(
    (sum, o) => sum + (o.tickets?.length ?? 0), 0
  )
  const totalRevenue  = confirmedOrders.reduce((sum, o) => sum + o.total_amount, 0)
  const pendingRevenue = pendingOrders.reduce((sum, o) => sum + o.total_amount, 0)

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl w-full mx-auto max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2 text-[16px]">
            <Trophy className="w-4 h-4 text-[#F5B92F] shrink-0" strokeWidth={1.75} />
            Histórico — {raffle.name}
          </DialogTitle>
          <DialogDescription>
            Prêmio: {raffle.prize} · Sorteio: {formatDate(raffle.draw_date)}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-6 pt-1">

            {/* ══ 1. NÚMERO(S) PREMIADO(S) + GANHADOR(ES) ══════════════════ */}
            <section className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#F5B92F]" strokeWidth={1.75} />
                {draws.length > 1 ? 'Números Premiados' : 'Número Premiado'}
              </h3>

              {draws.length === 0 ? (
                <div className="rounded-xl bg-white/3 border border-white/8 px-4 py-4 text-center">
                  <p className="text-[13px] text-muted-foreground">
                    Nenhum sorteio registrado para esta ação.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {draws.map((d) => (
                    <WinnerCard
                      key={d.id}
                      drawnNumber={d.number}
                      winner={winnerMap.get(d.number) ?? null}
                    />
                  ))}
                </div>
              )}
            </section>

            <div className="h-px bg-white/6" />

            {/* ══ 2. RESUMO GERAL ══════════════════════════════════════════ */}
            <section className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" strokeWidth={1.75} />
                Resumo da Ação
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-white/6 bg-card p-3 text-center">
                  <Calendar className="w-4 h-4 text-muted-foreground mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[11px] text-muted-foreground">Data do sorteio</p>
                  <p className="text-[12px] font-semibold text-foreground mt-0.5">
                    {formatDate(raffle.draw_date)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/6 bg-card p-3 text-center">
                  <Ticket className="w-4 h-4 text-muted-foreground mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[11px] text-muted-foreground">Total números</p>
                  <p className="text-[14px] font-bold text-foreground mt-0.5">{raffle.total_numbers}</p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[11px] text-muted-foreground">Confirmados</p>
                  <p className="text-[14px] font-bold text-emerald-400 mt-0.5">{confirmedCount}</p>
                </div>
                <div className="rounded-xl border border-[#F5B92F]/20 bg-[#F5B92F]/5 p-3 text-center">
                  <Clock className="w-4 h-4 text-[#F5B92F] mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[11px] text-muted-foreground">Pendentes</p>
                  <p className="text-[14px] font-bold text-[#F5B92F] mt-0.5">{pendingCount}</p>
                </div>
              </div>

              {/* Receita */}
              <div className="rounded-xl border border-white/6 bg-card p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                      Receita Confirmada
                    </p>
                    <p className="text-[20px] font-bold text-primary">{formatCurrency(totalRevenue)}</p>
                  </div>
                </div>
                {pendingRevenue > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      A receber (pend.)
                    </p>
                    <p className="text-[14px] font-semibold text-[#F5B92F]">
                      {formatCurrency(pendingRevenue)}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="h-px bg-white/6" />

            {/* ══ 3. LISTA DE COMPRADORES ══════════════════════════════════ */}
            <section className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                Compradores ({activeOrders.length})
              </h3>

              {activeOrders.length === 0 ? (
                <p className="text-[13px] text-muted-foreground text-center py-6">
                  Nenhum pedido registrado.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeOrders.map((order) => {
                    const nums = (order.tickets ?? [])
                      .map((t) => t.number)
                      .sort((a, b) => a - b)

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-white/6 bg-card p-3.5 space-y-2.5"
                      >
                        {/* Header do pedido */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">
                              {order.customer_name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {order.customer_whatsapp} · {formatDateTime(order.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              variant={order.status === 'confirmed' ? 'success' : 'warning'}
                              className="text-[10px]"
                            >
                              {order.status === 'confirmed' ? 'Pago' : 'Pendente'}
                            </Badge>
                            <a
                              href={whatsappLink(order.customer_whatsapp, order.customer_name)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-[10px] border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                              >
                                <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                              </Button>
                            </a>
                          </div>
                        </div>

                        {/* Números + valor */}
                        <div className="flex items-end justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
                            {nums.map((n) => (
                              <span
                                key={n}
                                className="inline-flex items-center justify-center rounded-md px-1.5 py-0.5
                                           text-[11px] font-bold leading-tight
                                           bg-primary/10 border border-primary/20 text-primary"
                              >
                                {String(n).padStart(2, '0')}
                              </span>
                            ))}
                            {nums.length === 0 && (
                              <span className="text-[11px] text-muted-foreground italic">sem tickets</span>
                            )}
                          </div>
                          <span className="text-[12px] font-semibold text-foreground shrink-0">
                            {formatCurrency(order.total_amount)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* ══ 4. ALERTA: CLIENTES QUE NÃO PAGARAM ══════════════════════ */}
            {pendingOrders.length > 0 && (
              <>
                <div className="h-px bg-white/6" />
                <section className="space-y-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-destructive flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Clientes que não pagaram ({pendingOrders.length})
                  </h3>

                  <div className="rounded-2xl border border-destructive/25 bg-destructive/5 divide-y divide-destructive/10 overflow-hidden">
                    {pendingOrders.map((order) => {
                      const nums = (order.tickets ?? [])
                        .map((t) => t.number)
                        .sort((a, b) => a - b)
                      return (
                        <div key={order.id} className="px-4 py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">
                              {order.customer_name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {nums.length} número{nums.length !== 1 ? 's' : ''} ·{' '}
                              {formatCurrency(order.total_amount)} ·{' '}
                              {order.customer_whatsapp}
                            </p>
                          </div>
                          <a
                            href={whatsappLink(order.customer_whatsapp, order.customer_name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0"
                          >
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px] border-destructive/30 text-destructive hover:bg-destructive/10"
                            >
                              <MessageCircle className="w-3 h-3 mr-1" strokeWidth={1.75} />
                              Cobrar
                            </Button>
                          </a>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-destructive/8 border border-destructive/20 px-3.5 py-3">
                    <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" strokeWidth={1.75} />
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Esses clientes reservaram números mas o pagamento ainda consta como{' '}
                      <span className="text-destructive font-semibold">Pendente</span>.
                      Total a receber:{' '}
                      <span className="text-foreground font-bold">{formatCurrency(pendingRevenue)}</span>.
                    </p>
                  </div>
                </section>
              </>
            )}

          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
