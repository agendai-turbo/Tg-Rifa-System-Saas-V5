/**
 * OperatorPage — Modo Operador (Vendas Presenciais)
 *
 * Fluxo em 3 passos:
 *  1. [tickets]  → Operador escolhe a rifa e clica nos números
 *  2. [customer] → Busca ou cadastra o cliente
 *  3. [confirm]  → Revisa e confirma a venda (pedido já confirmado direto)
 *
 * Após confirmação: banner de sucesso + estado reiniciado para nova venda.
 */

import { useState } from 'react'
import { ChevronDown, ShoppingBag, RefreshCw, Zap } from 'lucide-react'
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
import { formatCurrency } from '@/lib/utils'

export function OperatorPage() {
  const { raffles, loading: rafflesLoading } = useRaffles()
  const op = useOperator()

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

  const available = tickets.filter((t) => t.status === 'available').length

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
            <p className="text-[12px] text-muted-foreground">Vendas presenciais — registre direto no sistema</p>
          </div>
          <Badge variant="secondary" className="ml-auto text-[11px] shrink-0 flex items-center gap-1">
            <ShoppingBag className="w-3 h-3" strokeWidth={1.75} />
            Operador
          </Badge>
        </div>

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

            {/* ── Indicador de passo ── */}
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

            {/* ── Conteúdo do passo atual ── */}
            <div>
              {op.step === 'tickets'  && renderTicketsStep()}
              {op.step === 'customer' && renderCustomerStep()}
              {op.step === 'confirm'  && renderConfirmStep()}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}
