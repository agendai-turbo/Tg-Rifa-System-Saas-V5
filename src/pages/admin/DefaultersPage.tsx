/**
 * DefaultersPage — Inadimplentes
 *
 * Lista todos os clientes com pedidos "fiados" (payment_pending = true).
 * Permite:
 *  - Ver quais rifas/bilhetes estão com pagamento pendente
 *  - Marcar como pago (limpa payment_pending)
 *  - Contato direto via WhatsApp para cobrança
 */

import { useState, useEffect, useCallback } from 'react'
import { AdminLayout }     from '@/components/admin/AdminLayout'
import { Badge }           from '@/components/ui/badge'
import { Button }          from '@/components/ui/button'
import { customerService } from '@/services/customerService'
import { orderService }    from '@/services/orderService'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  AlertTriangle, MessageCircle, CheckCircle2,
  RefreshCw, ChevronDown, ChevronUp,
} from 'lucide-react'
import type { Customer, CustomerOrder } from '@/types'

export function DefaultersPage() {
  const [defaulters, setDefaulters] = useState<Customer[]>([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState<string | null>(null)
  const [expanded,   setExpanded]   = useState<string | null>(null)
  // Mapa orderId → loading de "marcar como pago"
  const [paidLoading, setPaidLoading] = useState<Record<string, boolean>>({})

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await customerService.getDefaulters()
      setDefaulters(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const toggle = (id: string) =>
    setExpanded((prev) => (prev === id ? null : id))

  const handleMarkAsPaid = async (orderId: string, customerId: string) => {
    setPaidLoading((prev) => ({ ...prev, [orderId]: true }))
    try {
      await orderService.markAsPaid(orderId)
      // Remove o pedido pago da lista local
      setDefaulters((prev) =>
        prev
          .map((c) => {
            if (c.id !== customerId) return c
            const remaining = (c.orders ?? []).filter((o) => o.id !== orderId)
            return { ...c, orders: remaining }
          })
          // Remove clientes que não têm mais pendências
          .filter((c) => (c.orders ?? []).length > 0)
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPaidLoading((prev) => ({ ...prev, [orderId]: false }))
    }
  }

  // Total geral em aberto
  const totalPending = defaulters.reduce((sum, c) =>
    sum + (c.orders ?? []).reduce((s, o) => s + Number(o.total_amount), 0), 0
  )

  return (
    <AdminLayout>
      <div className="space-y-5">

        {/* ── Header ── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
            <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 text-red-400" strokeWidth={1.75} />
            Inadimplentes
            {defaulters.length > 0 && (
              <Badge variant="destructive" className="text-[11px] font-normal">
                {defaulters.length} cliente{defaulters.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </h1>
          <Button variant="outline" size="sm" onClick={fetch} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
        </div>

        {/* ── Resumo total em aberto ── */}
        {defaulters.length > 0 && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                Total em aberto
              </p>
              <p className="text-[26px] font-bold text-red-400">{formatCurrency(totalPending)}</p>
            </div>
            <AlertTriangle className="w-10 h-10 text-red-400/20" strokeWidth={1.5} />
          </div>
        )}

        {/* ── Info sobre o que é venda fiada ── */}
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/5 border border-amber-500/15 px-3.5 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Clientes listados aqui foram atendidos com{' '}
            <span className="text-foreground font-medium">Venda Fiada</span> no Modo Operador.
            Os números estão{' '}
            <span className="text-[#3DD16A] font-medium">confirmados e reservados</span>, mas o
            pagamento ainda não foi recebido. Ao receber, clique em{' '}
            <span className="text-foreground font-medium">Marcar como Pago</span>.
          </p>
        </div>

        {/* ── Estados ── */}
        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && defaulters.length === 0 && (
          <div className="text-center py-16 text-muted-foreground space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[#3DD16A]/30" strokeWidth={1.5} />
            <p className="text-[14px] font-medium text-foreground">Tudo em dia!</p>
            <p className="text-[13px]">Nenhum cliente com pagamento pendente no momento.</p>
          </div>
        )}

        {/* ── Lista de inadimplentes ── */}
        <div className="space-y-3">
          {defaulters.map((customer) => {
            const orders     = (customer.orders ?? []) as (CustomerOrder & { payment_pending?: boolean })[]
            const totalOwed  = orders.reduce((s, o) => s + Number(o.total_amount), 0)
            const isOpen     = expanded === customer.id

            return (
              <div
                key={customer.id}
                className="rounded-2xl border border-red-500/20 bg-card shadow-card overflow-hidden hover:border-red-500/30 transition-colors"
              >
                {/* ── Cabeçalho (clicável) ── */}
                <button
                  onClick={() => toggle(customer.id)}
                  className="w-full text-left p-4 hover:bg-white/3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1">
                      {/* Nome + badges */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-[14px] text-foreground">{customer.name}</p>
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                          Pagamento Pendente
                        </span>
                        <Badge variant="outline" className="text-[11px]">
                          {orders.length} pedido{orders.length !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      {/* WhatsApp */}
                      <p className="text-[12px] text-[#3DD16A] flex items-center gap-1">
                        <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                        {customer.whatsapp}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[16px] font-bold text-red-400">
                        {formatCurrency(totalOwed)}
                      </span>
                      {isOpen
                        ? <ChevronUp className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                        : <ChevronDown className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                      }
                    </div>
                  </div>
                </button>

                {/* ── Pedidos expandidos ── */}
                {isOpen && (
                  <div className="border-t border-white/6 bg-white/2 p-4 space-y-3">

                    {orders.map((order) => {
                      const nums = (order.ticket_numbers ?? []).slice().sort((a, b) => a - b)
                      const isMarkingPaid = paidLoading[order.id] ?? false

                      return (
                        <div
                          key={order.id}
                          className="rounded-xl border border-red-500/15 bg-background p-3 space-y-2.5"
                        >
                          {/* Rifa + valor */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-[13px] font-medium text-foreground">
                                {order.raffle_name ?? 'Rifa'}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDate(order.created_at)}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                                Pagamento Pendente
                              </span>
                              <span className="text-[13px] font-bold text-foreground">
                                {formatCurrency(order.total_amount)}
                              </span>
                            </div>
                          </div>

                          {/* Bilhetes */}
                          <div className="flex flex-wrap gap-1">
                            {nums.map((n) => (
                              <span
                                key={n}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#3DD16A]/15 text-[#3DD16A] text-[11px] font-bold border border-[#3DD16A]/25"
                              >
                                {String(n).padStart(2, '0')}
                              </span>
                            ))}
                            {nums.length === 0 && (
                              <span className="text-[11px] text-muted-foreground italic">sem bilhetes</span>
                            )}
                          </div>

                          {/* Ação: marcar como pago */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full border-[#3DD16A]/30 text-[#3DD16A] hover:bg-[#3DD16A]/10"
                            disabled={isMarkingPaid}
                            onClick={() => handleMarkAsPaid(order.id, customer.id)}
                          >
                            {isMarkingPaid ? (
                              <span className="flex items-center gap-2">
                                <span className="w-3 h-3 border-2 border-[#3DD16A]/40 border-t-[#3DD16A] rounded-full animate-spin" />
                                Registrando…
                              </span>
                            ) : (
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Marcar como Pago
                              </span>
                            )}
                          </Button>
                        </div>
                      )
                    })}

                    {/* WhatsApp de cobrança */}
                    <Button asChild size="sm" variant="success" className="w-full">
                      <a
                        href={`https://wa.me/55${customer.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                        Cobrar via WhatsApp
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </AdminLayout>
  )
}
