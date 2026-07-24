/**
 * OperatorPage — Modo Operador (Vendas Presenciais + Cancelamentos)
 *
 * Fluxo em 3 passos (Venda):
 *  1. [tickets]  → Operador escolhe a rifa e clica nos números
 *  2. [customer] → Busca ou cadastra o cliente
 *  3. [confirm]  → Revisa e confirma a venda (pedido já confirmado direto)
 *
 * Nova funcionalidade (Cancelamento):
 *  - [cancellation] → Lista bilhetes vendidos e permite cancelamento
 *
 * Após confirmação: banner de sucesso + estado reiniciado para nova venda.
 */

import { useState } from 'react'
import { ChevronDown, ShoppingBag, RefreshCw, Zap, XCircle, Users, Wrench } from 'lucide-react'
import { AdminLayout }             from '@/components/admin/AdminLayout'
import { OperatorTicketGrid }      from '@/components/admin/operator/OperatorTicketGrid'
import { OperatorCustomerSelector } from '@/components/admin/operator/OperatorCustomerSelector'
import { OperatorConfirmPanel }    from '@/components/admin/operator/OperatorConfirmPanel'
import { OperatorSaleSuccess }     from '@/components/admin/operator/OperatorSaleSuccess'
import { Button }       from '@/components/ui/button'
import { Badge }        from '@/components/ui/badge'
import { useRaffles }   from '@/hooks/useRaffle'
import { useTickets }   from '@/hooks/useTickets'
import { useOperator }  from '@/hooks/useOperator'
import { useOrders }    from '@/hooks/useOrders'
import { ticketService } from '@/services/ticketService'
import { formatCurrency } from '@/lib/utils'

export function OperatorPage() {
  const { raffles, loading: rafflesLoading } = useRaffles()
  const op = useOperator()
  const [mode, setMode] = useState<'sale' | 'cancellation'>('sale')

  // Seleciona a primeira rifa automaticamente quando a lista carrega
  const [autoSelected, setAutoSelected] = useState(false)
  if (!rafflesLoading && raffles.length > 0 && !op.selectedRaffle && !autoSelected) {
    op.selectRaffle(raffles[0])
    setAutoSelected(true)
  }

  // Tickets da rifa selecionada (realtime incluso via hook)
  const {
    tickets,
    loading: ticketsLoading,
    refresh: refreshTickets,
  } = useTickets(op.selectedRaffle?.id ?? '')

  // Pedidos da rifa selecionada (para modo cancelamento)
  const { 
    allOrders: orders, 
    loading: ordersLoading, 
    cancelOrder,
    refresh: refreshOrders 
  } = useOrders(op.selectedRaffle?.id)

  const available = tickets.filter((t) => t.status === 'available').length

  // ── Modo Cancelamento: cancelar bilhetes vendidos ──────────
  const renderCancellationMode = () => {
    return (
      <div className="space-y-5">
        {/* ── Seletor de rifa ── */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <select
              value={op.selectedRaffle?.id ?? ''}
              onChange={(e) => {
                const raffle = raffles.find((r) => r.id === e.target.value) ?? null
                op.selectRaffle(raffle)
                setAutoSelected(true)
              }}
              disabled={rafflesLoading}
              className="w-full appearance-none text-[13px] border border-white/8 rounded-xl px-3 py-2.5 pr-8 bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
              aria-label="Selecionar rifa"
            >
              {rafflesLoading && <option>Carregando rifas…</option>}
              {raffles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
              {!rafflesLoading && raffles.length === 0 && (
                <option disabled>Nenhuma rifa cadastrada</option>
              )}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={refreshOrders}
            disabled={ordersLoading}
            aria-label="Atualizar pedidos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
        </div>

        {/* ── Info da rifa selecionada ── */}
        {op.selectedRaffle && (
          <div className="flex flex-wrap gap-2 text-[12px]">
            <Badge variant="secondary">{op.selectedRaffle.prize}</Badge>
            <Badge variant="outline">{formatCurrency(op.selectedRaffle.ticket_price)} / bilhete</Badge>
            <Badge variant="outline">{op.selectedRaffle.total_numbers} números</Badge>
          </div>
        )}

        {!op.selectedRaffle ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-[13px]">Selecione uma rifa para ver os bilhetes vendidos.</p>
          </div>
        ) : (() => {
          const activeOrders = orders.filter((o) => o.status !== 'canceled')
          const soldTickets = new Map<number, { order: any, ticket: any }>()
          
          activeOrders.forEach((order) => {
            order.tickets?.forEach((ticket) => {
              soldTickets.set(ticket.number, { order, ticket })
            })
          })

          if (soldTickets.size === 0) {
            return (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-20" strokeWidth={1.5} />
                <p className="text-[13px]">Nenhum bilhete vendido nesta rifa ainda.</p>
              </div>
            )
          }

          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-foreground">
                  Bilhetes Vendidos ({soldTickets.size})
                </h3>
              </div>

              {ordersLoading ? (
                <div className="flex justify-center py-10">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Array.from(soldTickets.entries())
                    .sort(([a], [b]) => a - b)
                    .map(([number, { order, ticket }]) => (
                      <SoldTicketCard
                        key={ticket.id}
                        number={number}
                        order={order}
                        ticket={ticket}
                        onCancel={async () => {
                          await cancelOrder(order.id)
                          await refreshTickets()
                        }}
                      />
                    ))}
                </div>
              )}
            </div>
          )
        })()}
      </div>
    )
  }

  // ── Passo 1: selecionar bilhetes ──────────────────────────
  const renderTicketsStep = () => (
    <div className="space-y-5">

      {/* ── Seletor de rifa ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <select
            value={op.selectedRaffle?.id ?? ''}
            onChange={(e) => {
              const raffle = raffles.find((r) => r.id === e.target.value) ?? null
              op.selectRaffle(raffle)
              setAutoSelected(true)
            }}
            disabled={rafflesLoading}
            className="w-full appearance-none text-[13px] border border-white/8 rounded-xl px-3 py-2.5 pr-8 bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            aria-label="Selecionar rifa"
          >
            {rafflesLoading && <option>Carregando rifas…</option>}
            {raffles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
            {!rafflesLoading && raffles.length === 0 && (
              <option disabled>Nenhuma rifa cadastrada</option>
            )}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={refreshTickets}
          disabled={ticketsLoading}
          aria-label="Atualizar bilhetes"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${ticketsLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Atualizar</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
          onClick={async () => {
            if (!op.selectedRaffle) return
            try {
              const count = await ticketService.sanitizeOrphanTickets(op.selectedRaffle.id)
              await refreshTickets()
              alert(count > 0 ? `Sincronização concluída: ${count} bilhete(s) órfão(s) destravado(s) e liberado(s)!` : 'Nenhum bilhete órfão encontrado. Todos os números já estão consistentes!')
            } catch (err) {
              alert(`Erro ao destravar bilhetes: ${(err as Error).message}`)
            }
          }}
          disabled={ticketsLoading || !op.selectedRaffle}
          title="Corrigir e destravar bilhetes pendentes sem cliente/pedido"
        >
          <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Destravar Pendências</span>
        </Button>
      </div>

      {/* ── Info da rifa selecionada ── */}
      {op.selectedRaffle && (
        <div className="flex flex-wrap gap-2 text-[12px]">
          <Badge variant="secondary">{op.selectedRaffle.prize}</Badge>
          <Badge variant="outline">{formatCurrency(op.selectedRaffle.ticket_price)} / bilhete</Badge>
          <Badge variant="outline">{op.selectedRaffle.total_numbers} números</Badge>
        </div>
      )}

      {/* ── Grid de tickets ── */}
      {ticketsLoading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-[13px]">Nenhum bilhete encontrado para esta rifa.</p>
        </div>
      ) : (
        <OperatorTicketGrid
          tickets={tickets}
          selectedNumbers={op.selectedNumbers}
          quotaMap={op.quotaMap}
          ticketPrice={op.selectedRaffle?.ticket_price ?? 0}
          onToggle={op.toggleNumber}
          onSetQuota={op.setNumberQuota}
          onClearSelection={op.clearNumbers}
        />
      )}

      {/* ── Barra de seleção (aparece quando há números selecionados) ── */}
      {op.selectedNumbers.length > 0 && op.selectedRaffle && (
        <div className="sticky bottom-4 z-10">
          <div className="rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md shadow-card-hover p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground">
                {op.selectedNumbers.length} bilhete{op.selectedNumbers.length !== 1 ? 's' : ''} selecionado{op.selectedNumbers.length !== 1 ? 's' : ''}
              </p>
              <p className="text-[22px] font-bold text-primary leading-tight">
                {formatCurrency(op.total)}
              </p>
            </div>
            <Button
              onClick={op.goToCustomer}
              className="shrink-0"
              disabled={available === 0}
            >
              Próximo: Cliente →
            </Button>
          </div>
        </div>
      )}
    </div>
  )

  // ── Passo 2: selecionar/criar cliente ─────────────────────
  const renderCustomerStep = () => (
    <OperatorCustomerSelector
      onSelect={op.selectCustomer}
      onCreateAndSelect={op.createAndSelectCustomer}
      onBack={op.goBackToTickets}
      loading={op.loading}
      error={op.error}
    />
  )

  // ── Passo 3: confirmar venda ──────────────────────────────
  const renderConfirmStep = () => {
    if (!op.selectedRaffle || !op.selectedCustomer) return null
    return (
      <OperatorConfirmPanel
        raffle={op.selectedRaffle}
        customer={op.selectedCustomer}
        selectedNumbers={op.selectedNumbers}
        quotaMap={op.quotaMap}
        total={op.total}
        loading={op.loading}
        error={op.error}
        onConfirm={op.confirmSale}
        onConfirmCredit={op.confirmCreditSale}
        onBack={op.goBackToCustomer}
      />
    )
  }

  // ── Indicador de progresso ────────────────────────────────
  const steps = [
    { key: 'tickets',  label: 'Bilhetes' },
    { key: 'customer', label: 'Cliente'  },
    { key: 'confirm',  label: 'Confirmar'},
  ] as const

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto space-y-5">

        {/* ── Cabeçalho da página ── */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl gradient-accent flex items-center justify-center shadow-button shrink-0">
            <Zap className="w-4.5 h-4.5 text-white" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-[20px] md:text-[24px] font-bold tracking-tight text-foreground leading-tight">
              Modo Operador
            </h1>
            <p className="text-[12px] text-muted-foreground">
              {mode === 'sale' ? 'Vendas presenciais — registre direto no sistema' : 'Cancelar bilhetes vendidos'}
            </p>
          </div>
          <Badge variant="secondary" className="ml-auto text-[11px] shrink-0 flex items-center gap-1">
            <ShoppingBag className="w-3 h-3" strokeWidth={1.75} />
            Operador
          </Badge>
        </div>

        {/* ── Seletor de Modo ── */}
        {!rafflesLoading && raffles.length > 0 && (
          <div className="flex gap-2">
            <Button
              variant={mode === 'sale' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setMode('sale')
                // Reset do estado do operador ao trocar para modo venda
                op.selectRaffle(op.selectedRaffle)
              }}
              className="flex-1"
            >
              <Zap className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
              Vender Bilhetes
            </Button>
            <Button
              variant={mode === 'cancellation' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMode('cancellation')}
              className="flex-1"
            >
              <XCircle className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
              Cancelar Bilhetes
            </Button>
          </div>
        )}

        {/* ── Sem rifas cadastradas ── */}
        {!rafflesLoading && raffles.length === 0 && (
          <div className="rounded-2xl border border-white/6 bg-card p-8 text-center space-y-2">
            <p className="text-[14px] font-medium text-foreground">Nenhuma rifa ativa</p>
            <p className="text-[13px] text-muted-foreground">
              Crie uma rifa em <strong>Rifas</strong> antes de registrar vendas.
            </p>
          </div>
        )}

        {!rafflesLoading && raffles.length > 0 && (
          <>
            {/* ── Banner de última venda ── */}
            {op.lastSale && (
              <OperatorSaleSuccess
                sale={op.lastSale}
                onDismiss={op.dismissLastSale}
              />
            )}

            {/* ── Indicador de passo (apenas no modo venda) ── */}
            {mode === 'sale' && (
              <div className="flex items-center gap-0">
                {steps.map((s, i) => {
                  const isActive   = op.step === s.key
                  const isPast     = steps.findIndex((x) => x.key === op.step) > i
                  return (
                    <div key={s.key} className="flex items-center flex-1 last:flex-none">
                      <div className={`flex items-center gap-1.5 ${isActive ? 'text-primary' : isPast ? 'text-[#3DD16A]' : 'text-muted-foreground'}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0
                          ${isActive ? 'bg-primary text-white' : isPast ? 'bg-[#3DD16A]/20 text-[#3DD16A]' : 'bg-white/6 text-muted-foreground'}`}>
                          {isPast ? '✓' : i + 1}
                        </span>
                        <span className="text-[12px] font-medium hidden xs:block">{s.label}</span>
                      </div>
                      {i < steps.length - 1 && (
                        <div className={`flex-1 h-px mx-2 ${isPast ? 'bg-[#3DD16A]/40' : 'bg-white/8'}`} />
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* ── Conteúdo do modo atual ── */}
            <div>
              {mode === 'sale' && (
                <>
                  {op.step === 'tickets'  && renderTicketsStep()}
                  {op.step === 'customer' && renderCustomerStep()}
                  {op.step === 'confirm'  && renderConfirmStep()}
                </>
              )}
              {mode === 'cancellation' && renderCancellationMode()}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}

// ── SoldTicketCard: Card para bilhetes vendidos no modo cancelamento ──
interface SoldTicketCardProps {
  number: number
  order: any
  ticket: any
  onCancel: () => Promise<void>
}

function SoldTicketCard({ number, order, ticket, onCancel }: SoldTicketCardProps) {
  const [showConfirm, setShowConfirm] = useState(false)
  const [canceling, setCanceling] = useState(false)

  const handleCancel = async () => {
    setCanceling(true)
    try {
      await onCancel()
      setShowConfirm(false)
    } finally {
      setCanceling(false)
    }
  }

  const unitValue = ticket.custom_amount 
    ? Number(ticket.custom_amount)
    : (order.total_amount / (order.tickets?.length || 1))

  const whatsappLink = `https://wa.me/55${order.customer_whatsapp}`

  return (
    <div className="rounded-xl border border-white/6 bg-card p-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-primary/20 text-primary font-bold text-[13px] flex items-center justify-center">
            {String(number).padStart(2, '0')}
          </span>
          <div>
            <p className="font-medium text-[14px] text-foreground">{order.customer_name}</p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-[#3DD16A] hover:underline"
            >
              {order.customer_whatsapp}
            </a>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[13px] font-semibold text-foreground">{formatCurrency(unitValue)}</p>
          <Badge 
            variant={order.status === 'confirmed' ? 'success' : 'warning'}
            className="text-[10px]"
          >
            {order.status === 'confirmed' ? 'Pago' : 'Pendente'}
          </Badge>
        </div>
      </div>

      {order.payment_pending && (
        <div className="px-2 py-1 rounded-md bg-red-500/10 border border-red-500/20">
          <p className="text-[10px] text-red-400 font-medium">Pagamento Pendente (Fiado)</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          onClick={() => setShowConfirm(true)}
        >
          <XCircle className="w-3 h-3 mr-1" strokeWidth={2} />
          Cancelar Bilhete
        </Button>
      </div>

      {/* Modal de Confirmação */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !canceling && setShowConfirm(false)}
          />
          <div className="relative bg-card border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <XCircle className="w-5 h-5 text-destructive" strokeWidth={2} />
              </div>
              <div>
                <h3 className="text-[16px] font-semibold text-foreground">Cancelar Bilhete</h3>
                <p className="text-[12px] text-muted-foreground">Esta ação não pode ser desfeita</p>
              </div>
            </div>
            
            <div className="space-y-2 mb-6">
              <p className="text-[13px] text-foreground">
                Cancelar o bilhete <span className="font-semibold">#{String(number).padStart(2, '0')}</span> de <span className="font-semibold">{order.customer_name}</span>?
              </p>
              <p className="text-[12px] text-muted-foreground">
                O número voltará a ficar disponível para venda. {order.payment_pending ? 'O valor pendente será removido do financeiro.' : 'A transação será revertida no financeiro.'}
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowConfirm(false)}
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
    </div>
  )
}